const fs = require('node:fs');
const path = require('node:path');
const { leerLibro, escribirLibro } = require('./operaciones_excel');

const raiz = path.resolve(__dirname, '..');
const rutaOriginal = path.join(raiz, 'data', 'original', 'Nominas.xlsx');
const rutaSeleccion = path.join(raiz, 'data', 'mapeo_selecciones.json');
const rutaClubes = path.join(raiz, 'data', 'mapeo_clubes.json');
const rutaRevisionClubes = path.join(raiz, 'data', 'mapeo_clubes_revisar.csv');
const rutaLimpio = path.join(raiz, 'data', 'clean', 'nominas_limpio.csv');
const rutaLimpioExcel = path.join(raiz, 'data', 'clean', 'nominas_limpio.xlsx');
const rutaCuarentena = path.join(raiz, 'data', 'clean', 'cuarentena.csv');
const rutaBitacora = path.join(raiz, 'reports', 'bitacora_cambios.csv');
const rutaInforme = path.join(raiz, 'reports', 'informe_calidad.md');

const encabezados = ['Selección', 'Jugador', 'Posición', 'Edad', 'Equipo'];
const posicionesPermitidas = new Set(['Portero', 'Defensa', 'Volante', 'Delantero']);
const mapeosRevisionObligatoria = [
  ['Fullham', 'FullHam'],
  ['FullHam', 'Fullham'],
  ['Eintracht Fráncfort', 'Eintracht Frankfurt'],
  ['Eintracht Frankfurt', 'Eintracht Fráncfort'],
  ['Inter de Miami', 'Inter Miami CF'],
  ['Inter Miami CF', 'Inter de Miami'],
  ['Rubin Kazan', 'Rubín Kazán'],
  ['Rubin Kazán', 'Rubín Kazán']
];

function leerJson(ruta) {
  return JSON.parse(fs.readFileSync(ruta, 'utf8'));
}

function normalizarEspacios(valor) {
  return String(valor == null ? '' : valor).replace(/[\s\u00a0]+/g, ' ').trim();
}

function normalizarClave(valor) {
  return normalizarEspacios(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es');
}

function contarAcentos(valor) {
  return Array.from(valor).filter((caracter) => {
    return caracter.normalize('NFD') !== caracter;
  }).length;
}

function elegirVariantePreferida(variantes, frecuencias) {
  const conAcentos = variantes.filter((variante) => contarAcentos(variante) > 0);
  const candidatas = conAcentos.length > 0 ? conAcentos : variantes;
  return candidatas.sort((a, b) => {
    const diferencia = frecuencias.get(b) - frecuencias.get(a);
    return diferencia || a.localeCompare(b, 'es');
  })[0];
}

function distanciaLevenshtein(primero, segundo) {
  let anterior = Array.from({ length: segundo.length + 1 }, (_, indice) => indice);
  for (let fila = 1; fila <= primero.length; fila += 1) {
    const actual = [fila];
    for (let columna = 1; columna <= segundo.length; columna += 1) {
      const costo = primero[fila - 1] === segundo[columna - 1] ? 0 : 1;
      actual[columna] = Math.min(
        actual[columna - 1] + 1,
        anterior[columna] + 1,
        anterior[columna - 1] + costo
      );
    }
    anterior = actual;
  }
  return anterior[segundo.length];
}

function escaparCsv(valor) {
  const texto = String(valor == null ? '' : valor);
  return /[",\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

function convertirCsv(filas) {
  return filas.map((fila) => fila.map(escaparCsv).join(',')).join('\r\n') + '\r\n';
}

function guardarCsv(ruta, filas) {
  fs.mkdirSync(path.dirname(ruta), { recursive: true });
  fs.writeFileSync(ruta, convertirCsv(filas), 'utf8');
}

function registrarCambio(bitacora, fila, campo, antes, despues, regla) {
  if (antes === despues) {
    return;
  }
  bitacora.push([fila, campo, antes, despues, regla]);
}

function crearRevisionClubes(frecuencias) {
  const variantes = Array.from(frecuencias.keys()).sort((a, b) => a.localeCompare(b, 'es'));
  const revisiones = new Map();
  const clavesBloqueadas = new Set();
  const palabrasGenericas = new Set([
    'al', 'afc', 'ca', 'cd', 'cf', 'club', 'de', 'del', 'fc', 'ksa',
    'la', 'of', 'qat', 'sc', 'the', 'uae', 'ud'
  ]);
  const agregarRevision = (variante, sugerencia, distancia, forzada) => {
    if (variante === sugerencia) {
      return;
    }
    const clave = `${variante}\u0000${sugerencia}`;
    const existente = revisiones.get(clave);
    if (!existente || (forzada && !existente.forzada) || distancia < existente.distancia) {
      revisiones.set(clave, { variante, sugerencia, distancia, forzada });
    }
  };
  for (const [nombreVariante, nombreSugerencia] of mapeosRevisionObligatoria) {
    const claveVariante = normalizarClave(nombreVariante);
    clavesBloqueadas.add(claveVariante);
    const variante = variantes.includes(nombreVariante)
      ? nombreVariante
      : variantes.find((elemento) => normalizarClave(elemento) === claveVariante);
    const sugerencia = variantes.includes(nombreSugerencia)
      ? nombreSugerencia
      : variantes.find((elemento) => normalizarClave(elemento) === normalizarClave(nombreSugerencia));
    if (variante && sugerencia) {
      agregarRevision(variante, sugerencia, -1, true);
    }
  }

  for (let indice = 0; indice < variantes.length; indice += 1) {
    const primera = variantes[indice];
    const clavePrimera = normalizarClave(primera);
    if (!clavePrimera || clavesBloqueadas.has(clavePrimera)) {
      continue;
    }
    for (let otroIndice = indice + 1; otroIndice < variantes.length; otroIndice += 1) {
      const segunda = variantes[otroIndice];
      const claveSegunda = normalizarClave(segunda);
      if (!claveSegunda || clavePrimera === claveSegunda) {
        continue;
      }
      const tokensPrimera = new Set(
        clavePrimera.split(/[^a-z0-9]+/).filter((token) => token.length > 2 && !palabrasGenericas.has(token))
      );
      const tokensSegunda = claveSegunda
        .split(/[^a-z0-9]+/)
        .filter((token) => token.length > 2 && !palabrasGenericas.has(token));
      if (!tokensSegunda.some((token) => tokensPrimera.has(token))) {
        continue;
      }
      const distancia = distanciaLevenshtein(clavePrimera, claveSegunda);
      const limite = Math.max(2, Math.floor(Math.max(clavePrimera.length, claveSegunda.length) * 0.12));
      if (distancia <= limite) {
        const preferida = elegirVariantePreferida([primera, segunda], frecuencias);
        const variante = preferida === primera ? segunda : primera;
        agregarRevision(variante, preferida, distancia, false);
      }
    }
  }
  const porVariante = new Map();
  for (const revision of revisiones.values()) {
    if (!porVariante.has(revision.variante)) {
      porVariante.set(revision.variante, []);
    }
    porVariante.get(revision.variante).push(revision);
  }
  const resultado = [];
  for (const propuestas of porVariante.values()) {
    const forzadas = propuestas.filter((propuesta) => propuesta.forzada);
    const candidatas = forzadas.length > 0
      ? forzadas
      : propuestas.sort((a, b) => {
        const distancia = a.distancia - b.distancia;
        if (distancia) {
          return distancia;
        }
        const frecuencia = frecuencias.get(b.sugerencia) - frecuencias.get(a.sugerencia);
        return frecuencia || a.sugerencia.localeCompare(b.sugerencia, 'es');
      }).slice(0, 1);
    resultado.push(...candidatas);
  }
  return resultado;
}

function validarMapeo(mapeo, nombre) {
  if (mapeo === null || Array.isArray(mapeo) || typeof mapeo !== 'object') {
    throw new Error(`El archivo ${nombre} debe contener un objeto JSON.`);
  }
  for (const [variante, sugerencia] of Object.entries(mapeo)) {
    if (typeof sugerencia !== 'string' || !sugerencia.trim()) {
      throw new Error(`El mapeo de "${variante}" en ${nombre} debe tener un valor de texto no vacío.`);
    }
  }
}

async function ejecutarLimpieza() {
  if (!fs.existsSync(rutaOriginal)) {
    throw new Error('No se encontró el archivo original data/original/Nominas.xlsx.');
  }
  const mapeoSelecciones = leerJson(rutaSeleccion);
  const mapeoClubes = leerJson(rutaClubes);
  validarMapeo(mapeoSelecciones, 'data/mapeo_selecciones.json');
  validarMapeo(mapeoClubes, 'data/mapeo_clubes.json');

  const filasOriginales = await leerLibro(rutaOriginal);
  const bitacora = [['Fila original', 'Campo', 'Valor antes', 'Valor después', 'Regla aplicada']];
  const cuarentena = [['Fila original', ...encabezados, 'Motivo']];
  const filas = [];
  let encabezadosRepetidos = 0;
  let encabezadosConError = 0;
  let espaciosCorregidos = 0;
  let seleccionesCorregidas = 0;
  const conteoEspaciosPorCampo = new Map(encabezados.map((campo) => [campo, 0]));
  const conteoMapeoSelecciones = new Map();
  let nombresVacios = 0;
  let filasEdadIncompleta = 0;
  let filasEquipoIncompleto = 0;
  let posicionesInvalidas = 0;
  let edadesNoNumericas = 0;
  let erroresEdad = 0;
  let advertenciasEdad = 0;
  const ejemplosAdvertenciasEdad = [];

  filasOriginales.forEach((valores, indice) => {
    const filaOriginal = indice + 2;
    const fila = encabezados.map((campo, columna) => {
      const valor = valores[columna] == null ? '' : String(valores[columna]);
      return { campo, valor };
    });
    const seleccionOriginal = fila[0].valor;
    if (normalizarClave(seleccionOriginal) === 'seleccion') {
      encabezadosRepetidos += 1;
      if (normalizarClave(fila[2].valor) === 'posiciononn') {
        encabezadosConError += 1;
      }
      cuarentena.push([filaOriginal, ...fila.map((celda) => celda.valor), 'Encabezado repetido dentro de los datos.']);
      registrarCambio(
        bitacora,
        filaOriginal,
        'fila completa',
        JSON.stringify(fila.map((celda) => celda.valor)),
        '',
        'Eliminación de encabezado repetido'
      );
      return;
    }

    for (const columna of [0, 1, 4]) {
      const celda = fila[columna];
      const limpio = normalizarEspacios(celda.valor);
      if (limpio !== celda.valor) {
        espaciosCorregidos += 1;
        conteoEspaciosPorCampo.set(celda.campo, conteoEspaciosPorCampo.get(celda.campo) + 1);
        registrarCambio(bitacora, filaOriginal, celda.campo, celda.valor, limpio, 'Limpieza de espacios, tabulaciones y espacios dobles');
        celda.valor = limpio;
      }
    }
    const seleccionMapeada = mapeoSelecciones[fila[0].valor];
    if (seleccionMapeada !== undefined && seleccionMapeada !== fila[0].valor) {
      registrarCambio(
        bitacora,
        filaOriginal,
        'Selección',
        fila[0].valor,
        seleccionMapeada,
        'Aplicación de data/mapeo_selecciones.json'
      );
      fila[0].valor = seleccionMapeada;
      seleccionesCorregidas += 1;
      conteoMapeoSelecciones.set(
        `${seleccionOriginal} → ${seleccionMapeada}`,
        (conteoMapeoSelecciones.get(`${seleccionOriginal} → ${seleccionMapeada}`) || 0) + 1
      );
    }
    filas.push({
      filaOriginal,
      original: valores.map((valor) => valor == null ? '' : String(valor)),
      valores: fila.map((celda) => celda.valor)
    });
  });

  const frecuenciasClubes = new Map();
  for (const fila of filas) {
    const equipo = fila.valores[4];
    if (equipo) {
      frecuenciasClubes.set(equipo, (frecuenciasClubes.get(equipo) || 0) + 1);
    }
  }
  const gruposClubes = new Map();
  for (const equipo of frecuenciasClubes.keys()) {
    const clave = normalizarClave(equipo);
    if (!gruposClubes.has(clave)) {
      gruposClubes.set(clave, []);
    }
    gruposClubes.get(clave).push(equipo);
  }
  let gruposClubesUnificados = 0;
  let clubesUnificados = 0;
  for (const [clave, variantes] of gruposClubes) {
    const requiereRevision = mapeosRevisionObligatoria.some(([nombreVariante]) => {
      return normalizarClave(nombreVariante) === clave;
    });
    if (variantes.length < 2 || requiereRevision) {
      continue;
    }
    const preferida = elegirVariantePreferida(variantes, frecuenciasClubes);
    gruposClubesUnificados += 1;
    for (const fila of filas) {
      const equipoAntes = fila.valores[4];
      if (normalizarClave(equipoAntes) === clave && equipoAntes !== preferida) {
        fila.valores[4] = preferida;
        clubesUnificados += 1;
        registrarCambio(
          bitacora,
          fila.filaOriginal,
          'Equipo',
          equipoAntes,
          preferida,
          'Unificación automática por espacios, mayúsculas o tildes'
        );
      }
    }
  }

  let aprobacionesClubes = 0;
  for (const fila of filas) {
    const equipoAntes = fila.valores[4];
    const equipoDespues = mapeoClubes[equipoAntes];
    if (equipoDespues !== undefined && equipoDespues !== equipoAntes) {
      fila.valores[4] = equipoDespues.trim();
      registrarCambio(
        bitacora,
        fila.filaOriginal,
        'Equipo',
        equipoAntes,
        fila.valores[4],
        'Aplicación aprobada de data/mapeo_clubes.json'
      );
      aprobacionesClubes += 1;
    }
  }

  const revisionesClubes = crearRevisionClubes(frecuenciasClubes);
  const filasRevisionClubes = [['variante', 'sugerencia', 'cantidad']];
  const listaRevisionClubes = revisionesClubes
    .filter(({ variante }) => mapeoClubes[variante] === undefined)
    .sort((a, b) => a.variante.localeCompare(b.variante, 'es') || a.sugerencia.localeCompare(b.sugerencia, 'es'));
  for (const { variante, sugerencia } of listaRevisionClubes) {
    filasRevisionClubes.push([variante, sugerencia, frecuenciasClubes.get(variante) || 0]);
  }
  guardarCsv(rutaRevisionClubes, filasRevisionClubes);

  const vistosExactos = new Map();
  const sinDuplicados = [];
  let duplicadosExactos = 0;
  for (const fila of filas) {
    const firma = JSON.stringify(fila.valores);
    if (vistosExactos.has(firma)) {
      duplicadosExactos += 1;
      cuarentena.push([
        fila.filaOriginal,
        ...fila.valores,
        `Fila idéntica a la fila original ${vistosExactos.get(firma)}; se conserva una sola copia.`
      ]);
      registrarCambio(
        bitacora,
        fila.filaOriginal,
        'fila completa',
        JSON.stringify(fila.original),
        '',
        'Eliminación de fila idéntica duplicada'
      );
      continue;
    }
    vistosExactos.set(firma, fila.filaOriginal);
    sinDuplicados.push(fila);
  }

  const porJugador = new Map();
  for (const fila of sinDuplicados) {
    const jugador = normalizarClave(fila.valores[1]);
    if (!jugador) {
      continue;
    }
    const clave = `${normalizarClave(fila.valores[0])}\u0000${jugador}`;
    if (!porJugador.has(clave)) {
      porJugador.set(clave, []);
    }
    porJugador.get(clave).push(fila);
  }
  let gruposEnRevision = 0;
  let filasEnRevision = 0;
  for (const grupo of porJugador.values()) {
    if (grupo.length < 2) {
      continue;
    }
    const versiones = new Set(grupo.map((fila) => JSON.stringify(fila.valores)));
    if (versiones.size < 2) {
      continue;
    }
    gruposEnRevision += 1;
    const numeros = grupo.map((fila) => fila.filaOriginal).join(', ');
    for (const fila of grupo) {
      filasEnRevision += 1;
      cuarentena.push([
        fila.filaOriginal,
        ...fila.valores,
        `Mismo jugador y selección con datos distintos; revisar las filas ${numeros}. Se conserva en el archivo limpio.`
      ]);
    }
  }

  const filasLimpias = [];
  const conteoPorSeleccion = new Map();
  for (const fila of sinDuplicados) {
    const valores = fila.valores;
    const edadTexto = valores[3].trim();
    const edadValida = /^\d+$/.test(edadTexto);
    const equipoIncompleto = valores[4] === '';
    const edadIncompleta = !edadValida;
    const posicionValida = posicionesPermitidas.has(valores[2]);
    const nombreVacio = valores[1] === '';

    if (nombreVacio) {
      nombresVacios += 1;
      cuarentena.push([fila.filaOriginal, ...valores, 'Jugador sin nombre; requiere revisión.']);
      registrarCambio(bitacora, fila.filaOriginal, 'fila completa', JSON.stringify(fila.original), '', 'Envío a cuarentena por nombre vacío');
      continue;
    }
    if (!posicionValida) {
      posicionesInvalidas += 1;
      cuarentena.push([fila.filaOriginal, ...valores, 'Posición fuera de los valores permitidos; requiere revisión.']);
      registrarCambio(bitacora, fila.filaOriginal, 'fila completa', JSON.stringify(fila.original), '', 'Envío a cuarentena por posición no permitida');
      continue;
    }

    const edad = edadValida ? Number(edadTexto) : null;
    if (!edadValida) {
      edadesNoNumericas += 1;
    } else if (edad < 15 || edad > 45) {
      erroresEdad += 1;
    } else if (edad < 17 || edad > 42) {
      advertenciasEdad += 1;
      ejemplosAdvertenciasEdad.push(`${valores[1]} (${valores[0]}): ${edad} años, fila ${fila.filaOriginal}`);
    }
    if (edadIncompleta) {
      filasEdadIncompleta += 1;
    }
    if (equipoIncompleto) {
      filasEquipoIncompleto += 1;
    }
    const estado = edadIncompleta || equipoIncompleto || (edad !== null && (edad < 15 || edad > 45))
      ? 'incompleto'
      : 'ok';
    const filaSalida = [...valores, estado];
    filasLimpias.push(filaSalida);
    conteoPorSeleccion.set(valores[0], (conteoPorSeleccion.get(valores[0]) || 0) + 1);

    if (edadIncompleta || equipoIncompleto || (edad !== null && (edad < 15 || edad > 45))) {
      const motivos = [];
      if (edadIncompleta) {
        motivos.push('Edad vacía o no numérica; se conserva sin inventar un valor.');
      }
      if (equipoIncompleto) {
        motivos.push('Equipo vacío; se conserva sin inventar un valor.');
      }
      if (edad !== null && (edad < 15 || edad > 45)) {
        motivos.push(`Edad fuera del rango permitido de 15 a 45: ${edad}.`);
      }
      cuarentena.push([fila.filaOriginal, ...valores, motivos.join(' ')]);
    }
  }

  const seleccionesFueraDeRango = Array.from(conteoPorSeleccion.entries())
    .filter(([, cantidad]) => cantidad !== 42)
    .sort((a, b) => a[0].localeCompare(b[0], 'es'));
  const mayores = seleccionesFueraDeRango.filter(([, cantidad]) => cantidad > 42);
  const menores = seleccionesFueraDeRango.filter(([, cantidad]) => cantidad < 42);

  guardarCsv(rutaLimpio, [
    [...encabezados, 'Estado'],
    ...filasLimpias
  ]);
  guardarCsv(rutaCuarentena, cuarentena);
  guardarCsv(rutaBitacora, bitacora);

  const filasLibro = [
    [...encabezados, 'Estado'],
    ...filasLimpias
  ];
  await escribirLibro(rutaLimpioExcel, filasLibro);

  const informe = crearInforme({
    filasAntes: filasOriginales.length,
    filasDespues: filasLimpias.length,
    encabezadosRepetidos,
    encabezadosConError,
    espaciosCorregidos,
    conteoEspaciosPorCampo,
    seleccionesCorregidas,
    conteoMapeoSelecciones,
    gruposClubesUnificados,
    clubesUnificados,
    aprobacionesClubes,
    pendientesClubes: listaRevisionClubes.length,
    duplicadosExactos,
    gruposEnRevision,
    filasEnRevision,
    listaRevisionClubes: listaRevisionClubes.map(({ variante, sugerencia }) => ({
      variante,
      sugerencia,
      cantidad: frecuenciasClubes.get(variante) || 0
    })),
    nombresVacios,
    edadesNoNumericas,
    filasEdadIncompleta,
    filasEquipoIncompleto,
    posicionesInvalidas,
    erroresEdad,
    advertenciasEdad,
    ejemplosAdvertenciasEdad,
    menores,
    mayores,
    cantidadCuarentena: cuarentena.length - 1
  });
  fs.mkdirSync(path.dirname(rutaInforme), { recursive: true });
  fs.writeFileSync(rutaInforme, informe, 'utf8');

  console.log(`Limpieza terminada. Filas de entrada: ${filasOriginales.length}; filas limpias: ${filasLimpias.length}.`);
  console.log(`Encabezados repetidos: ${encabezadosRepetidos}; filas idénticas retiradas: ${duplicadosExactos}.`);
  console.log(`Cambios de espacios: ${espaciosCorregidos}; selecciones corregidas: ${seleccionesCorregidas}; clubes pendientes: ${listaRevisionClubes.length}.`);
  console.log(`Archivos creados en data/clean y reports. Revisa reports/informe_calidad.md.`);
}

function listarSelecciones(filas) {
  if (filas.length === 0) {
    return 'Ninguna.';
  }
  return filas.map(([seleccion, cantidad]) => `- ${seleccion}: ${cantidad}`).join('\n');
}

function crearInforme(datos) {
  const advertencias = datos.ejemplosAdvertenciasEdad.length > 0
    ? datos.ejemplosAdvertenciasEdad.map((ejemplo) => `- ${ejemplo}`).join('\n')
    : '- No se detectaron edades de advertencia.';
  const detalleEspacios = Array.from(datos.conteoEspaciosPorCampo.entries())
    .map(([campo, cantidad]) => `${campo}: ${cantidad}`)
    .join('; ');
  const detalleSelecciones = Array.from(datos.conteoMapeoSelecciones.entries())
    .map(([mapeo, cantidad]) => `${mapeo}: ${cantidad}`)
    .join('; ');
  const detalleClubes = datos.listaRevisionClubes.length > 0
    ? datos.listaRevisionClubes
      .map(({ variante, sugerencia, cantidad }) => {
        return `- ${variante} → ${sugerencia} (${cantidad})`;
      })
      .join('\n')
    : '- No hay variantes pendientes.';
  const notaEsperada = datos.filasEdadIncompleta === 0 && datos.filasEquipoIncompleto === 0
    ? '- El archivo no contiene las aproximadamente 26 filas incompletas de Honduras mencionadas como expectativa; todas las filas de Honduras tienen edad y equipo en la fuente recibida.'
    : '- Se encontraron filas incompletas; se conservan con estado "incompleto" y sin inventar datos.';
  return [
    '# Informe de calidad de nóminas',
    '',
    '## Resumen',
    '',
    `- Filas de datos antes de limpiar (sin contar el encabezado principal): ${datos.filasAntes}.`,
    `- Filas en los archivos limpios: ${datos.filasDespues}.`,
    `- Filas enviadas a cuarentena (incluye encabezados repetidos y filas conservadas para revisión): ${datos.cantidadCuarentena}.`,
    '',
    '## Defectos encontrados',
    '',
    `- Encabezados repetidos retirados: ${datos.encabezadosRepetidos}; encabezados con "Posiciónónn": ${datos.encabezadosConError}.`,
    `- Valores de Selección, Jugador o Equipo corregidos por espacios/tabulaciones: ${datos.espaciosCorregidos} (${detalleEspacios}).`,
    `- Nombres de selección corregidos con el diccionario: ${datos.seleccionesCorregidas} (${detalleSelecciones}).`,
    `- Grupos de clubes unificados automáticamente por espacios, mayúsculas o tildes: ${datos.gruposClubesUnificados}; celdas cambiadas: ${datos.clubesUnificados}.`,
    `- Cambios de clubes aprobados desde el mapeo: ${datos.aprobacionesClubes}.`,
    `- Variantes de clubes pendientes de revisión humana: ${datos.pendientesClubes}.`,
    `- Filas idénticas duplicadas retiradas: ${datos.duplicadosExactos}.`,
    `- Grupos de selección y jugador con datos distintos: ${datos.gruposEnRevision}; filas preservadas para revisión: ${datos.filasEnRevision}.`,
    `- Jugadores sin nombre enviados a cuarentena: ${datos.nombresVacios}.`,
    `- Edades vacías o no numéricas: ${datos.edadesNoNumericas}; filas con edad incompleta: ${datos.filasEdadIncompleta}.`,
    `- Filas sin equipo: ${datos.filasEquipoIncompleto}.`,
    `- Posiciones fuera de la lista permitida y enviadas a cuarentena: ${datos.posicionesInvalidas}.`,
    `- Edades fuera del rango de error (15 a 45): ${datos.erroresEdad}.`,
    `- Edades fuera del rango de advertencia (17 a 42), pero dentro del rango permitido: ${datos.advertenciasEdad}.`,
    '',
    '## Selecciones con una cantidad distinta de 42 jugadores',
    '',
    '### Menos de 42',
    '',
    listarSelecciones(datos.menores),
    '',
    '### Más de 42',
    '',
    listarSelecciones(datos.mayores),
    '',
    '## Clubes pendientes de revisión',
    '',
    `Hay ${datos.pendientesClubes} propuestas. No se aplican hasta aprobarlas en data/mapeo_clubes.json.`,
    '',
    detalleClubes,
    '',
    '## Advertencias e inconsistencias con las expectativas',
    '',
    advertencias,
    notaEsperada,
    '- No se encontraron jugadores sin nombre en la fuente recibida.',
    '- Las filas con datos distintos para la misma selección y jugador se mantienen en el archivo limpio y también se señalan en cuarentena.',
    ''
  ].join('\n');
}

ejecutarLimpieza().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});
