const fs = require('node:fs/promises');
const path = require('node:path');
const JSZip = require('jszip');
const { XMLParser } = require('fast-xml-parser');

const analizadorXml = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  removeNSPrefix: true,
  parseTagValue: false,
  trimValues: false,
  isArray: (nombre) => ['Relationship', 'sheet', 'si', 'row', 'c'].includes(nombre)
});

function convertirALista(valor) {
  if (valor == null) {
    return [];
  }
  return Array.isArray(valor) ? valor : [valor];
}

function buscarAtributo(elemento, nombre) {
  if (!elemento || typeof elemento !== 'object') {
    return undefined;
  }
  const clave = Object.keys(elemento).find((elementoClave) => {
    if (!elementoClave.startsWith('@_')) {
      return false;
    }
    return elementoClave.slice(2).split(':').pop() === nombre;
  });
  return clave === undefined ? undefined : elemento[clave];
}

function extraerTexto(valor) {
  if (valor == null) {
    return '';
  }
  if (typeof valor === 'string' || typeof valor === 'number') {
    return String(valor);
  }
  if (Array.isArray(valor)) {
    return valor.map(extraerTexto).join('');
  }
  if (typeof valor === 'object') {
    return Object.entries(valor)
      .filter(([clave]) => !clave.startsWith('@_'))
      .map(([, contenido]) => extraerTexto(contenido))
      .join('');
  }
  return '';
}

function obtenerIndiceColumna(referencia) {
  const letras = /^[A-Z]+/.exec(referencia || '');
  if (!letras) {
    throw new Error(`Referencia de celda de Excel no válida: ${referencia || '(vacía)'}.`);
  }
  let indice = 0;
  for (const letra of letras[0]) {
    indice = indice * 26 + letra.charCodeAt(0) - 64;
  }
  return indice - 1;
}

async function leerXml(libro, ruta) {
  const archivo = libro.file(ruta);
  if (!archivo) {
    throw new Error(`El archivo Excel no contiene la parte necesaria: ${ruta}.`);
  }
  return analizadorXml.parse(await archivo.async('string'));
}

async function leerLibro(ruta, cantidadColumnas = 5) {
  const contenido = await fs.readFile(ruta);
  const libro = await JSZip.loadAsync(contenido);
  const libroXml = await leerXml(libro, 'xl/workbook.xml');
  const relacionesXml = await leerXml(libro, 'xl/_rels/workbook.xml.rels');
  const hojas = convertirALista(libroXml.workbook?.sheets?.sheet);
  if (hojas.length === 0) {
    throw new Error('El libro no contiene hojas.');
  }
  const relaciones = convertirALista(relacionesXml.Relationships?.Relationship);
  const idHoja = buscarAtributo(hojas[0], 'id');
  const relacionHoja = relaciones.find((relacion) => buscarAtributo(relacion, 'Id') === idHoja);
  if (!relacionHoja) {
    throw new Error('No se encontró la relación de la primera hoja del libro.');
  }
  const destino = String(buscarAtributo(relacionHoja, 'Target') || '');
  const rutaHoja = destino.startsWith('/')
    ? destino.slice(1)
    : path.posix.normalize(path.posix.join('xl', destino));
  const hojaXml = await leerXml(libro, rutaHoja);
  const cadenasXml = libro.file('xl/sharedStrings.xml')
    ? await leerXml(libro, 'xl/sharedStrings.xml')
    : null;
  const cadenas = cadenasXml
    ? convertirALista(cadenasXml.sst?.si).map((cadena) => extraerTexto(cadena))
    : [];
  const filasXml = convertirALista(hojaXml.worksheet?.sheetData?.row);
  if (filasXml.length === 0) {
    throw new Error('La hoja de Excel no contiene filas.');
  }
  return filasXml.slice(1).map((filaXml) => {
    const celdas = new Map();
    for (const celda of convertirALista(filaXml.c)) {
      const indice = obtenerIndiceColumna(String(buscarAtributo(celda, 'r') || ''));
      if (indice >= cantidadColumnas) {
        continue;
      }
      const tipo = buscarAtributo(celda, 't');
      let valor = extraerTexto(celda.v);
      if (tipo === 's' && valor !== '') {
        valor = cadenas[Number(valor)];
        if (valor === undefined) {
          throw new Error(`El libro contiene un índice de texto compartido no válido: ${celda.v}.`);
        }
      } else if (tipo === 'inlineStr') {
        valor = extraerTexto(celda.is);
      } else if (tipo === 'b') {
        valor = valor === '1' ? 'VERDADERO' : 'FALSO';
      }
      celdas.set(indice, valor == null ? '' : String(valor));
    }
    return Array.from({ length: cantidadColumnas }, (_, indice) => celdas.get(indice) || '');
  });
}

function escaparXml(valor) {
  return String(valor)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function obtenerReferenciaCelda(indice) {
  let letras = '';
  let numero = indice + 1;
  while (numero > 0) {
    numero -= 1;
    letras = String.fromCharCode(65 + (numero % 26)) + letras;
    numero = Math.floor(numero / 26);
  }
  return letras;
}

function crearXmlHoja(filas) {
  const ultimaColumna = obtenerReferenciaCelda(Math.max(0, filas[0].length - 1));
  const lineas = filas.map((fila, indiceFila) => {
    const numeroFila = indiceFila + 1;
    const celdas = fila.map((valor, indiceColumna) => {
      const referencia = `${obtenerReferenciaCelda(indiceColumna)}${numeroFila}`;
      const texto = valor == null ? '' : String(valor);
      if (indiceColumna === 3 && numeroFila > 1 && /^\d+$/.test(texto)) {
        return `<c r="${referencia}"><v>${texto}</v></c>`;
      }
      return `<c r="${referencia}" t="inlineStr"><is><t xml:space="preserve">${escaparXml(texto)}</t></is></c>`;
    }).join('');
    return `<row r="${numeroFila}">${celdas}</row>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${ultimaColumna}${filas.length}"/><sheetData>${lineas}</sheetData></worksheet>`;
}

async function escribirLibro(ruta, filas) {
  const libro = new JSZip();
  const contenidoTipos = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>';
  const relacionesPaquete = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
  const relacionesLibro = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>';
  const contenidoLibro = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Nóminas" sheetId="1" r:id="rId1"/></sheets></workbook>';
  const fechaFija = new Date('1980-01-01T00:00:00.000Z');
  const opcionesArchivo = { date: fechaFija, createFolders: false };
  libro.file('[Content_Types].xml', contenidoTipos, opcionesArchivo);
  libro.file('_rels/.rels', relacionesPaquete, opcionesArchivo);
  libro.file('xl/workbook.xml', contenidoLibro, opcionesArchivo);
  libro.file('xl/_rels/workbook.xml.rels', relacionesLibro, opcionesArchivo);
  libro.file('xl/worksheets/sheet1.xml', crearXmlHoja(filas), opcionesArchivo);
  await fs.mkdir(path.dirname(ruta), { recursive: true });
  const contenido = await libro.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 }
  });
  await fs.writeFile(ruta, contenido);
}

module.exports = { leerLibro, escribirLibro };
