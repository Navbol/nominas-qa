const path = require('node:path');
const aplicacionExpress = require('express');
const JSZip = require('jszip');
const { cargarDatos, cargarDatosLectura, guardarDatos } = require('./almacen_json');

const aplicacion = aplicacionExpress();
const rutaPublica = path.resolve(__dirname, '..', 'public');
const posicionesPermitidas = new Set(['Portero', 'Defensa', 'Volante', 'Delantero']);
const puerto = Number(process.env.PORT || 3000);

function limpiarTexto(valor) {
  return typeof valor === 'string' ? valor.replace(/\s+/g, ' ').trim() : '';
}

function normalizarClave(valor) {
  // La comparación ignora mayúsculas, tildes y espacios repetidos.
  return limpiarTexto(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es');
}

function promedio(valores) {
  if (valores.length === 0) {
    return null;
  }
  const suma = valores.reduce((total, valor) => total + valor, 0);
  return Math.round((suma / valores.length) * 10) / 10;
}

function edadValida(edad) {
  return Number.isInteger(edad) && edad >= 15 && edad <= 45;
}

function obtenerJugador(datos, jugador) {
  const seleccion = datos.selecciones.find((elemento) => elemento.id === jugador.seleccion_id);
  return {
    ...jugador,
    seleccion: seleccion ? seleccion.nombre : ''
  };
}

function validarObjeto(datos) {
  return datos !== null && typeof datos === 'object' && !Array.isArray(datos);
}

function validarJugador(datos, base, seleccionId, idIgnorar, validarSeleccionExistente = true) {
  if (!validarObjeto(datos)) {
    return { error: 'Completa los datos del jugador.' };
  }
  const nombre = limpiarTexto(datos.nombre);
  const equipo = limpiarTexto(datos.equipo);
  const posicion = limpiarTexto(datos.posicion);
  const edad = datos.edad;
  if (!nombre) {
    return { error: 'Escribe el nombre del jugador.' };
  }
  if (!posicionesPermitidas.has(posicion)) {
    return { error: 'Elige una posición válida: Portero, Defensa, Volante o Delantero.' };
  }
  if (!Number.isInteger(edad) || edad < 15 || edad > 45) {
    return { error: 'La edad debe ser un número entero entre 15 y 45 años.' };
  }
  if (!equipo) {
    return { error: 'Escribe el equipo del jugador.' };
  }
  if (validarSeleccionExistente && !base.selecciones.some((seleccion) => seleccion.id === seleccionId)) {
    return { error: 'Elige una selección existente.' };
  }
  const repetido = base.jugadores.some((jugador) => {
    return jugador.id !== idIgnorar
      && jugador.seleccion_id === seleccionId
      && normalizarClave(jugador.nombre) === normalizarClave(nombre);
  });
  if (repetido) {
    return { conflicto: 'Ya existe un jugador con ese nombre en esta selección.' };
  }
  return {
    jugador: {
      nombre,
      posicion,
      edad,
      equipo,
      estado: 'ok'
    }
  };
}

function proximoId(elementos) {
  return elementos.reduce((mayor, elemento) => Math.max(mayor, elemento.id), 0) + 1;
}

function crearResumenSeleccion(datos, seleccion) {
  const jugadores = datos.jugadores
    .filter((jugador) => jugador.seleccion_id === seleccion.id)
    .sort((primero, segundo) => primero.nombre.localeCompare(segundo.nombre, 'es'))
    .map((jugador) => obtenerJugador(datos, jugador));
  const edades = jugadores.map((jugador) => jugador.edad).filter(edadValida);
  return {
    id: seleccion.id,
    nombre: seleccion.nombre,
    cantidad_jugadores: jugadores.length,
    edad_promedio: promedio(edades),
    jugadores
  };
}

function crearResumenesSelecciones(datos, incluirJugadores) {
  const resumenes = datos.selecciones.map((seleccion) => {
    const resumen = {
      id: seleccion.id,
      nombre: seleccion.nombre,
      cantidad_jugadores: 0,
      edades: []
    };
    if (incluirJugadores) {
      resumen.jugadores = [];
    }
    return resumen;
  });
  const resumenPorId = new Map(resumenes.map((resumen) => [resumen.id, resumen]));

  for (const jugador of datos.jugadores) {
    const resumen = resumenPorId.get(jugador.seleccion_id);
    if (!resumen) {
      continue;
    }
    resumen.cantidad_jugadores += 1;
    if (edadValida(jugador.edad)) {
      resumen.edades.push(jugador.edad);
    }
    if (incluirJugadores) {
      resumen.jugadores.push(obtenerJugador(datos, jugador));
    }
  }

  return resumenes
    .map((resumen) => {
      if (incluirJugadores) {
        resumen.jugadores.sort((primero, segundo) => primero.nombre.localeCompare(segundo.nombre, 'es'));
      }
      const resultado = {
        id: resumen.id,
        nombre: resumen.nombre,
        cantidad_jugadores: resumen.cantidad_jugadores,
        edad_promedio: promedio(resumen.edades)
      };
      if (incluirJugadores) {
        resultado.jugadores = resumen.jugadores;
      }
      return resultado;
    })
    .sort((primera, segunda) => primera.nombre.localeCompare(segunda.nombre, 'es'));
}

function buscarJugadorPorId(datos, id) {
  const jugador = datos.jugadores.find((elemento) => elemento.id === Number(id));
  return jugador ? obtenerJugador(datos, jugador) : null;
}

function filasNomina(seleccion, jugadores) {
  return [
    ['Jugador', 'Selección', 'Posición', 'Edad', 'Equipo', 'Estado'],
    ...jugadores.map((jugador) => [
      jugador.nombre,
      seleccion.nombre,
      jugador.posicion,
      Number.isFinite(jugador.edad) ? jugador.edad : '',
      jugador.equipo || '',
      jugador.estado || ''
    ])
  ];
}

function escaparCampoCsv(valor) {
  const texto = String(valor ?? '');
  const seguro = /^[\t\r\n ]*[=+\-@]/.test(texto) ? `'${texto}` : texto;
  return `"${seguro.replace(/"/g, '""')}"`;
}

function escaparXml(valor) {
  return String(valor ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function crearLibroExcel(filas) {
  const zip = new JSZip();
  const letrasColumnas = ['A', 'B', 'C', 'D', 'E', 'F'];
  const filasXml = filas.map((fila, indiceFila) => {
    const numeroFila = indiceFila + 1;
    const celdas = fila.map((valor, indiceColumna) => {
      const referencia = `${letrasColumnas[indiceColumna]}${numeroFila}`;
      if (typeof valor === 'number') {
        return `<c r="${referencia}"><v>${valor}</v></c>`;
      }
      return `<c r="${referencia}" t="inlineStr"><is><t xml:space="preserve">${escaparXml(valor)}</t></is></c>`;
    }).join('');
    return `<row r="${numeroFila}">${celdas}</row>`;
  }).join('');

  zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
  zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  zip.file('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Nómina" sheetId="1" r:id="rId1"/></sheets></workbook>');
  zip.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
  zip.file('xl/worksheets/sheet1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${filasXml}</sheetData></worksheet>`);
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

aplicacion.use(aplicacionExpress.json({ limit: '1mb' }));
aplicacion.use(aplicacionExpress.static(rutaPublica));

aplicacion.get('/api/selecciones', (solicitud, respuesta) => {
  const datos = cargarDatosLectura();
  const incluirJugadores = solicitud.query.incluir_jugadores !== 'false';
  const selecciones = crearResumenesSelecciones(datos, incluirJugadores);
  respuesta.status(200).json(selecciones);
});

aplicacion.get('/api/selecciones/:id/descarga', async (solicitud, respuesta) => {
  const formato = solicitud.query.formato;
  if (formato !== 'csv' && formato !== 'xlsx') {
    return respuesta.status(400).json({ error: 'El formato debe ser csv o xlsx.' });
  }
  const datos = cargarDatosLectura();
  const seleccion = datos.selecciones.find((elemento) => elemento.id === Number(solicitud.params.id));
  if (!seleccion) {
    return respuesta.status(404).json({ error: 'No se encontró la selección.' });
  }
  const jugadores = datos.jugadores
    .filter((jugador) => jugador.seleccion_id === seleccion.id)
    .sort((primero, segundo) => primero.nombre.localeCompare(segundo.nombre, 'es'));
  const filas = filasNomina(seleccion, jugadores);
  const nombreArchivo = normalizarClave(seleccion.nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    || String(seleccion.id);
  respuesta.set('Content-Disposition', `attachment; filename="nomina-${nombreArchivo}.${formato}"`);
  if (formato === 'csv') {
    const contenido = `\uFEFF${filas.map((fila) => fila.map(escaparCampoCsv).join(',')).join('\r\n')}`;
    return respuesta.status(200).type('text/csv').send(contenido);
  }
  const contenido = await crearLibroExcel(filas);
  return respuesta.status(200)
    .type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    .send(contenido);
});

aplicacion.post('/api/selecciones', (solicitud, respuesta) => {
  const entrada = solicitud.body;
  if (!validarObjeto(entrada)) {
    return respuesta.status(400).json({ error: 'Completa los datos de la selección.' });
  }
  const nombre = limpiarTexto(entrada.nombre);
  if (!nombre) {
    return respuesta.status(400).json({ error: 'Escribe el nombre de la selección.' });
  }
  const datos = cargarDatos();
  if (datos.selecciones.some((seleccion) => normalizarClave(seleccion.nombre) === normalizarClave(nombre))) {
    return respuesta.status(409).json({ error: 'Ya existe una selección con ese nombre.' });
  }

  const listaJugadores = entrada.jugadores === undefined ? [] : entrada.jugadores;
  if (!Array.isArray(listaJugadores)) {
    return respuesta.status(400).json({ error: 'La lista de jugadores debe tener un formato válido.' });
  }
  const nuevosJugadores = [];
  for (const datosJugador of listaJugadores) {
    const validacion = validarJugador(datosJugador, datos, -1, null, false);
    if (validacion.error) {
      return respuesta.status(400).json({ error: validacion.error });
    }
    const duplicadoEnLista = nuevosJugadores.some((jugador) => {
      return normalizarClave(jugador.nombre) === normalizarClave(validacion.jugador.nombre);
    });
    if (duplicadoEnLista) {
      return respuesta.status(409).json({ error: 'La lista contiene jugadores repetidos en esta selección.' });
    }
    nuevosJugadores.push(validacion.jugador);
  }

  const seleccion = { id: proximoId(datos.selecciones), nombre };
  datos.selecciones.push(seleccion);
  for (const jugador of nuevosJugadores) {
    datos.jugadores.push({
      id: proximoId(datos.jugadores),
      seleccion_id: seleccion.id,
      ...jugador
    });
  }
  guardarDatos(datos);
  return respuesta.status(201).json(crearResumenSeleccion(datos, seleccion));
});

aplicacion.put('/api/selecciones/:id', (solicitud, respuesta) => {
  const datos = cargarDatos();
  const seleccion = datos.selecciones.find((elemento) => elemento.id === Number(solicitud.params.id));
  if (!seleccion) {
    return respuesta.status(404).json({ error: 'No se encontró la selección.' });
  }
  const nombre = limpiarTexto(solicitud.body && solicitud.body.nombre);
  if (!nombre) {
    return respuesta.status(400).json({ error: 'Escribe el nuevo nombre de la selección.' });
  }
  const repetida = datos.selecciones.some((elemento) => {
    return elemento.id !== seleccion.id && normalizarClave(elemento.nombre) === normalizarClave(nombre);
  });
  if (repetida) {
    return respuesta.status(409).json({ error: 'Ya existe una selección con ese nombre.' });
  }
  seleccion.nombre = nombre;
  guardarDatos(datos);
  return respuesta.status(200).json(crearResumenSeleccion(datos, seleccion));
});

aplicacion.delete('/api/selecciones/:id', (solicitud, respuesta) => {
  const datos = cargarDatos();
  const id = Number(solicitud.params.id);
  const indice = datos.selecciones.findIndex((seleccion) => seleccion.id === id);
  if (indice < 0) {
    return respuesta.status(404).json({ error: 'No se encontró la selección.' });
  }
  datos.selecciones.splice(indice, 1);
  datos.jugadores = datos.jugadores.filter((jugador) => jugador.seleccion_id !== id);
  guardarDatos(datos);
  return respuesta.status(200).json({ mensaje: 'La selección y sus jugadores fueron eliminados.' });
});

aplicacion.get('/api/jugadores', (solicitud, respuesta) => {
  const datos = cargarDatosLectura();
  const filtroSeleccion = limpiarTexto(solicitud.query.seleccion);
  const filtroEquipo = normalizarClave(solicitud.query.equipo || '');
  const filtroPosicion = normalizarClave(solicitud.query.posicion || '');
  const filtroTexto = normalizarClave(solicitud.query.texto || '');
  const nombresPorId = new Map(datos.selecciones.map((seleccion) => [seleccion.id, seleccion.nombre]));
  let jugadores = datos.jugadores.filter((jugador) => {
    const nombreSeleccion = nombresPorId.get(jugador.seleccion_id) || '';
    if (filtroSeleccion
      && String(jugador.seleccion_id) !== filtroSeleccion
      && normalizarClave(nombreSeleccion) !== normalizarClave(filtroSeleccion)) {
      return false;
    }
    if (filtroEquipo && !normalizarClave(jugador.equipo).includes(filtroEquipo)) {
      return false;
    }
    if (filtroPosicion && normalizarClave(jugador.posicion) !== filtroPosicion) {
      return false;
    }
    if (filtroTexto && ![jugador.nombre, jugador.equipo, nombreSeleccion]
      .some((valor) => normalizarClave(valor).includes(filtroTexto))) {
      return false;
    }
    return true;
  });
  jugadores.sort((primero, segundo) => primero.nombre.localeCompare(segundo.nombre, 'es'));

  const paginacionSolicitada = solicitud.query.pagina !== undefined || solicitud.query.limite !== undefined;
  if (!paginacionSolicitada) {
    return respuesta.status(200).json(jugadores.map((jugador) => ({
      ...jugador,
      seleccion: nombresPorId.get(jugador.seleccion_id) || ''
    })));
  }

  const pagina = solicitud.query.pagina === undefined ? 1 : Number(solicitud.query.pagina);
  const limite = solicitud.query.limite === undefined ? 50 : Number(solicitud.query.limite);
  if (!Number.isInteger(pagina) || pagina < 1) {
    return respuesta.status(400).json({ error: 'El número de página debe ser un entero mayor que cero.' });
  }
  if (!Number.isInteger(limite) || limite < 1 || limite > 100) {
    return respuesta.status(400).json({ error: 'La cantidad por página debe ser un entero entre 1 y 100.' });
  }
  const inicio = (pagina - 1) * limite;
  const datosPagina = jugadores.slice(inicio, inicio + limite).map((jugador) => ({
    ...jugador,
    seleccion: nombresPorId.get(jugador.seleccion_id) || ''
  }));
  return respuesta.status(200).json({
    datos: datosPagina,
    total: jugadores.length,
    pagina,
    limite
  });
});

aplicacion.post('/api/jugadores', (solicitud, respuesta) => {
  const datos = cargarDatos();
  const seleccionId = Number(solicitud.body && solicitud.body.seleccion_id);
  const validacion = validarJugador(solicitud.body, datos, seleccionId, null);
  if (validacion.error) {
    return respuesta.status(400).json({ error: validacion.error });
  }
  if (validacion.conflicto) {
    return respuesta.status(409).json({ error: validacion.conflicto });
  }
  const jugador = {
    id: proximoId(datos.jugadores),
    seleccion_id: seleccionId,
    ...validacion.jugador
  };
  datos.jugadores.push(jugador);
  guardarDatos(datos);
  return respuesta.status(201).json(obtenerJugador(datos, jugador));
});

aplicacion.put('/api/jugadores/:id', (solicitud, respuesta) => {
  const datos = cargarDatos();
  const jugador = datos.jugadores.find((elemento) => elemento.id === Number(solicitud.params.id));
  if (!jugador) {
    return respuesta.status(404).json({ error: 'No se encontró el jugador.' });
  }
  if (!validarObjeto(solicitud.body)) {
    return respuesta.status(400).json({ error: 'Indica qué dato del jugador quieres cambiar.' });
  }
  const campos = Object.keys(solicitud.body);
  if (campos.some((campo) => !['edad', 'equipo', 'posicion'].includes(campo))) {
    return respuesta.status(400).json({ error: 'Solo puedes cambiar la edad, el equipo y la posición del jugador.' });
  }
  if (campos.length === 0) {
    return respuesta.status(400).json({ error: 'Indica la edad, el equipo o la posición que quieres cambiar.' });
  }
  const actualizacion = {
    nombre: jugador.nombre,
    posicion: solicitud.body.posicion === undefined ? jugador.posicion : solicitud.body.posicion,
    edad: solicitud.body.edad === undefined ? jugador.edad : solicitud.body.edad,
    equipo: solicitud.body.equipo === undefined ? jugador.equipo : solicitud.body.equipo
  };
  const validacion = validarJugador(actualizacion, datos, jugador.seleccion_id, jugador.id);
  if (validacion.error) {
    return respuesta.status(400).json({ error: validacion.error });
  }
  jugador.posicion = validacion.jugador.posicion;
  jugador.edad = validacion.jugador.edad;
  jugador.equipo = validacion.jugador.equipo;
  guardarDatos(datos);
  return respuesta.status(200).json(obtenerJugador(datos, jugador));
});

aplicacion.delete('/api/jugadores/:id', (solicitud, respuesta) => {
  const datos = cargarDatos();
  const id = Number(solicitud.params.id);
  const indice = datos.jugadores.findIndex((jugador) => jugador.id === id);
  if (indice < 0) {
    return respuesta.status(404).json({ error: 'No se encontró el jugador.' });
  }
  datos.jugadores.splice(indice, 1);
  guardarDatos(datos);
  return respuesta.status(200).json({ mensaje: 'El jugador fue eliminado.' });
});

// Los empates de edad y de promedio se devuelven como listas.
aplicacion.get('/api/estadisticas', (solicitud, respuesta) => {
  const datos = cargarDatosLectura();
  const jugadoresConEdad = [];
  const edadesPorSeleccion = new Map(datos.selecciones.map((seleccion) => [
    seleccion.id,
    { suma: 0, cantidad: 0 }
  ]));
  let sumaEdadesGeneral = 0;
  let edadMinima = Infinity;
  let edadMaxima = -Infinity;

  for (const jugador of datos.jugadores) {
    if (!edadValida(jugador.edad)) {
      continue;
    }
    jugadoresConEdad.push(jugador);
    sumaEdadesGeneral += jugador.edad;
    edadMinima = Math.min(edadMinima, jugador.edad);
    edadMaxima = Math.max(edadMaxima, jugador.edad);
    const acumulado = edadesPorSeleccion.get(jugador.seleccion_id);
    if (acumulado) {
      acumulado.suma += jugador.edad;
      acumulado.cantidad += 1;
    }
  }

  if (jugadoresConEdad.length === 0) {
    return respuesta.status(200).json({
      jugadores_mas_jovenes: [],
      jugadores_mas_veteranos: [],
      promedio_edad_general: null,
      selecciones_menor_promedio_edad: [],
      selecciones_mayor_promedio_edad: []
    });
  }
  const promedios = datos.selecciones
    .map((seleccion) => {
      const acumulado = edadesPorSeleccion.get(seleccion.id);
      return !acumulado || acumulado.cantidad === 0 ? null : {
        id: seleccion.id,
        nombre: seleccion.nombre,
        edad_promedio: Math.round((acumulado.suma / acumulado.cantidad) * 10) / 10,
        promedio_sinRedondear: acumulado.suma / acumulado.cantidad
      };
    })
    .filter(Boolean);
  const promedioMinimo = promedios.length ? Math.min(...promedios.map((seleccion) => seleccion.promedio_sinRedondear)) : null;
  const promedioMaximo = promedios.length ? Math.max(...promedios.map((seleccion) => seleccion.promedio_sinRedondear)) : null;
  const nombresPorId = new Map(datos.selecciones.map((seleccion) => [seleccion.id, seleccion.nombre]));
  return respuesta.status(200).json({
    jugadores_mas_jovenes: jugadoresConEdad
      .filter((jugador) => jugador.edad === edadMinima)
      .map((jugador) => ({ ...jugador, seleccion: nombresPorId.get(jugador.seleccion_id) || '' })),
    jugadores_mas_veteranos: jugadoresConEdad
      .filter((jugador) => jugador.edad === edadMaxima)
      .map((jugador) => ({ ...jugador, seleccion: nombresPorId.get(jugador.seleccion_id) || '' })),
    promedio_edad_general: Math.round((sumaEdadesGeneral / jugadoresConEdad.length) * 10) / 10,
    selecciones_menor_promedio_edad: promedios
      .filter((seleccion) => seleccion.promedio_sinRedondear === promedioMinimo)
      .map(({ promedio_sinRedondear, ...seleccion }) => seleccion),
    selecciones_mayor_promedio_edad: promedios
      .filter((seleccion) => seleccion.promedio_sinRedondear === promedioMaximo)
      .map(({ promedio_sinRedondear, ...seleccion }) => seleccion)
  });
});

aplicacion.use('/api', (solicitud, respuesta) => {
  respuesta.status(404).json({ error: 'No se encontró la ruta solicitada.' });
});

aplicacion.use((error, solicitud, respuesta, siguiente) => {
  if (respuesta.headersSent) {
    return siguiente(error);
  }
  if (error.type === 'entity.parse.failed') {
    return respuesta.status(400).json({ error: 'El contenido enviado no tiene un formato válido.' });
  }
  console.error('Ocurrió un error al procesar la solicitud:', error.message);
  return respuesta.status(500).json({ error: 'Ocurrió un error. Inténtalo de nuevo.' });
});

try {
  cargarDatosLectura();
  const servidor = aplicacion.listen(puerto, '127.0.0.1', () => {
    console.log(`Nóminas QA está lista en http://localhost:${puerto}.`);
  });
  servidor.on('error', (error) => {
    console.error(`No se pudo iniciar la aplicación: ${error.message}`);
    process.exitCode = 1;
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
