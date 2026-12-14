const rutaApi = '/api';
const formatoEdad = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 });
const jugadoresPorPagina = 50;
const posicionesOrdenadas = ['Portero', 'Defensa', 'Volante', 'Delantero'];
let seleccionesActuales = [];
let jugadoresActuales = [];
let resultadosConsultaActuales = [];
let paginaJugadores = 1;
let paginaConsulta = 1;
let totalJugadores = 0;
let totalResultadosConsulta = 0;
let seleccionesCargadas = false;
let jugadoresCargados = false;
let estadisticasCargadas = false;
let consultaRealizada = false;
let consultaPendiente = false;
let seleccionesRenderizadas = false;
let seleccionesPendientesActualizacion = false;
let jugadoresPendientes = false;
let promesaCargarSelecciones = null;
let controladorConsulta = null;
let controladorJugadores = null;
let secuenciaConsulta = 0;
let secuenciaJugadores = 0;
const solicitudesPaginacion = new Map();

function crearElemento(etiqueta, atributos = {}, texto = '') {
  const elemento = document.createElement(etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (nombre === 'clase') {
      elemento.className = valor;
    } else if (nombre === 'texto') {
      elemento.textContent = valor;
    } else {
      elemento.setAttribute(nombre, valor);
    }
  }
  if (texto) {
    elemento.textContent = texto;
  }
  return elemento;
}

function mostrarMensaje(tipo, texto) {
  const mensajeExito = document.getElementById('mensaje-exito');
  const mensajeError = document.getElementById('mensaje-error');
  mensajeExito.hidden = tipo !== 'exito';
  mensajeError.hidden = tipo !== 'error';
  mensajeExito.textContent = tipo === 'exito' ? texto : '';
  mensajeError.textContent = tipo === 'error' ? texto : '';
}

function bloquearFormulario(formulario, textoCarga) {
  if (formulario.dataset.enviando === 'true') {
    return null;
  }
  formulario.dataset.enviando = 'true';
  const controles = Array.from(formulario.elements);
  const estadosAnteriores = controles.map((control) => control.disabled);
  const botonEnviar = formulario.querySelector('button[type="submit"]');
  const textoAnterior = botonEnviar ? botonEnviar.textContent : '';
  controles.forEach((control) => {
    control.disabled = true;
  });
  if (botonEnviar) {
    botonEnviar.textContent = textoCarga;
  }
  return () => {
    controles.forEach((control, indice) => {
      control.disabled = estadosAnteriores[indice];
    });
    if (botonEnviar) {
      botonEnviar.textContent = textoAnterior;
    }
    delete formulario.dataset.enviando;
  };
}

function bloquearBoton(boton, textoCarga, contenedor = boton) {
  if (boton.disabled) {
    return null;
  }
  const textoAnterior = boton.textContent;
  const controles = Array.from(new Set([
    boton,
    ...contenedor.querySelectorAll('button, input, select, textarea')
  ]));
  const estadosAnteriores = controles.map((control) => control.disabled);
  controles.forEach((control) => {
    control.disabled = true;
  });
  boton.textContent = textoCarga;
  return () => {
    controles.forEach((control, indice) => {
      if (control.isConnected) {
        control.disabled = estadosAnteriores[indice];
      }
    });
    boton.textContent = textoAnterior;
  };
}

function desbloquearFilaJugador(id) {
  const filas = document.querySelectorAll('#filas-jugadores tr');
  for (const fila of filas) {
    const boton = fila.querySelector(`button[data-id="${id}"]`);
    if (!boton) continue;
    fila.querySelectorAll('button').forEach((control) => {
      control.disabled = false;
    });
    return;
  }
}

function bloquearPaginacion(contenedorId) {
  const contenedor = document.getElementById(contenedorId);
  let estado = solicitudesPaginacion.get(contenedorId);
  if (!estado) {
    estado = { activas: 0 };
    solicitudesPaginacion.set(contenedorId, estado);
  }
  estado.activas += 1;
  contenedor.setAttribute('aria-busy', 'true');
  contenedor.querySelectorAll('button').forEach((boton) => {
    boton.disabled = true;
  });
  return () => {
    estado.activas -= 1;
    if (estado.activas > 0) {
      contenedor.querySelectorAll('button').forEach((boton) => {
        boton.disabled = true;
      });
      return;
    }
    solicitudesPaginacion.delete(contenedorId);
    contenedor.removeAttribute('aria-busy');
    const consulta = contenedorId === 'paginacion-consultas';
    const pagina = consulta ? paginaConsulta : paginaJugadores;
    const total = consulta ? totalResultadosConsulta : totalJugadores;
    const totalPaginas = Math.max(1, Math.ceil(total / jugadoresPorPagina));
    contenedor.querySelectorAll('button').forEach((boton) => {
      boton.disabled = boton.dataset.testid.includes('btn-anterior-')
        ? pagina <= 1
        : pagina >= totalPaginas;
    });
  };
}

async function solicitar(ruta, opciones = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`${rutaApi}${ruta}`, {
      ...opciones,
      headers: {
        'Content-Type': 'application/json',
        ...(opciones.headers || {})
      }
    });
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error;
    }
    throw new Error('No se pudo conectar con la aplicación. Comprueba que esté en marcha.');
  }
  let resultado;
  try {
    resultado = await respuesta.json();
  } catch {
    throw new Error('La aplicación respondió con un mensaje que no se pudo leer.');
  }
  if (!respuesta.ok) {
    throw new Error(resultado.error || 'No se pudo completar la solicitud.');
  }
  return resultado;
}

function formatearPromedio(valor) {
  return valor === null || valor === undefined ? 'Sin edades registradas' : `${formatoEdad.format(valor)} años`;
}

function actualizarOpcionesSeleccion() {
  const filtro = document.getElementById('filtro-seleccion');
  const formulario = document.getElementById('jugador-seleccion');
  const filtroElegido = filtro.value;
  const seleccionElegida = formulario.value;

  filtro.replaceChildren(crearElemento('option', { value: '' }, 'Todas las selecciones'));
  formulario.replaceChildren(crearElemento('option', { value: '' }, 'Elige una selección'));
  for (const seleccion of seleccionesActuales) {
    const opcionFiltro = crearElemento('option', { value: String(seleccion.id) }, seleccion.nombre);
    const opcionFormulario = crearElemento('option', { value: String(seleccion.id) }, seleccion.nombre);
    filtro.append(opcionFiltro);
    formulario.append(opcionFormulario);
  }
  filtro.value = filtroElegido;
  formulario.value = seleccionElegida;
}

function formatearEstado(estado) {
  return estado === 'incompleto' ? 'Incompleto' : 'Completo';
}

function agregarCelda(fila, valor, etiqueta) {
  const celda = crearElemento('td', { 'data-etiqueta': etiqueta });
  celda.textContent = valor === null || valor === undefined || valor === '' ? '—' : String(valor);
  fila.append(celda);
}

function renderizarTablaJugadores(contenedor, jugadores, incluirAcciones) {
  contenedor.replaceChildren();
  for (const jugador of jugadores) {
    const fila = crearElemento('tr', { 'data-testid': `${incluirAcciones ? 'fila-jugador' : 'fila-resultado'}-${jugador.id}` });
    agregarCelda(fila, jugador.nombre, 'Jugador');
    agregarCelda(fila, jugador.seleccion, 'Selección');
    agregarCelda(fila, jugador.posicion, 'Posición');
    agregarCelda(fila, jugador.edad, 'Edad');
    agregarCelda(fila, jugador.equipo, 'Equipo');
    agregarCelda(fila, formatearEstado(jugador.estado), 'Estado');
    if (incluirAcciones) {
      const celda = crearElemento('td', { 'data-etiqueta': 'Acciones' });
      const acciones = crearElemento('div', { clase: 'acciones-fila' });
      acciones.append(
        crearElemento('button', {
          type: 'button',
          'data-accion': 'editar',
          'data-id': String(jugador.id),
          'data-testid': `btn-editar-jugador-${jugador.id}`
        }, 'Editar'),
        crearElemento('button', {
          type: 'button',
          clase: 'boton-peligro',
          'data-accion': 'eliminar',
          'data-id': String(jugador.id),
          'data-testid': `btn-eliminar-jugador-${jugador.id}`
        }, 'Eliminar')
      );
      celda.append(acciones);
      fila.append(celda);
    }
    contenedor.append(fila);
  }
}

function renderizarPaginacion(contenedorId, total, pagina, prefijo, alCambiar) {
  const contenedor = document.getElementById(contenedorId);
  const totalPaginas = Math.max(1, Math.ceil(total / jugadoresPorPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const desde = total === 0 ? 0 : (paginaActual - 1) * jugadoresPorPagina + 1;
  const hasta = Math.min(paginaActual * jugadoresPorPagina, total);
  const anterior = crearElemento('button', {
    type: 'button',
    clase: 'boton-secundario',
    'data-testid': `btn-anterior-${prefijo}`
  }, 'Anterior');
  anterior.disabled = paginaActual === 1;
  anterior.addEventListener('click', () => alCambiar(paginaActual - 1));

  const estado = crearElemento('span', { 'aria-live': 'polite', 'data-testid': `estado-paginacion-${prefijo}` });
  estado.textContent = total === 0
    ? 'No hay jugadores para mostrar.'
    : `Mostrando ${desde}-${hasta} de ${total} jugadores. Página ${paginaActual} de ${totalPaginas}.`;

  const siguiente = crearElemento('button', {
    type: 'button',
    clase: 'boton-secundario',
    'data-testid': `btn-siguiente-${prefijo}`
  }, 'Siguiente');
  siguiente.disabled = paginaActual === totalPaginas;
  siguiente.addEventListener('click', () => alCambiar(paginaActual + 1));

  contenedor.replaceChildren(anterior, estado, siguiente);
  contenedor.hidden = total <= jugadoresPorPagina;
  return paginaActual;
}

function textoListaJugadores(jugadores) {
  if (!jugadores.length) {
    return 'No hay jugadores registrados.';
  }
  return jugadores
    .map((jugador) => `${jugador.nombre} (${jugador.posicion}, ${jugador.edad ?? 'edad pendiente'})`)
    .join(' · ');
}

function renderizarEstadisticas(estadisticas) {
  const contenedor = document.getElementById('tarjetas-estadisticas');
  contenedor.replaceChildren();
  const tarjetas = [
    ['Promedio de edad general', formatearPromedio(estadisticas.promedio_edad_general), 'promedio-general'],
    ['Jugadores más jóvenes', textoListaJugadores(estadisticas.jugadores_mas_jovenes), 'jugadores-mas-jovenes'],
    ['Jugadores más veteranos', textoListaJugadores(estadisticas.jugadores_mas_veteranos), 'jugadores-mas-veteranos'],
    ['Selección con menor promedio', textoSelecciones(estadisticas.selecciones_menor_promedio_edad), 'seleccion-menor-promedio'],
    ['Selección con mayor promedio', textoSelecciones(estadisticas.selecciones_mayor_promedio_edad), 'seleccion-mayor-promedio']
  ];
  for (const [titulo, contenido, prueba] of tarjetas) {
    const tarjeta = crearElemento('article', {
      clase: 'tarjeta-estadistica',
      'data-testid': `tarjeta-estadistica-${prueba}`
    });
    tarjeta.append(
      crearElemento('h3', {}, titulo),
      crearElemento('p', { 'data-testid': `valor-estadistica-${prueba}` }, contenido)
    );
    contenedor.append(tarjeta);
  }
  contenedor.hidden = false;
  document.getElementById('estado-estadisticas').hidden = true;
}

async function informarCambioGuardado(mensaje, actualizarSelecciones = false) {
  mostrarMensaje('exito', mensaje);
  try {
    await refrescarVistasTrasCambio(actualizarSelecciones);
  } catch (error) {
    mostrarMensaje('error', `El cambio se guardó, pero no se pudo actualizar la información. ${error.message}`);
  }
}

function textoSelecciones(selecciones) {
  if (!selecciones.length) {
    return 'Sin datos disponibles';
  }
  return selecciones.map((seleccion) => {
    return `${seleccion.nombre} (${formatearPromedio(seleccion.edad_promedio)})`;
  }).join(' · ');
}

function crearListaJugadoresSeleccion(seleccion, jugadores) {
  const lista = crearElemento('ul', {
    clase: 'lista-jugadores-seleccion',
    'data-testid': `lista-jugadores-seleccion-${seleccion.id}`
  });
  if (jugadores.length === 0) {
    lista.append(crearElemento('li', {
      'data-testid': `sin-jugadores-seleccion-${seleccion.id}`
    }, 'No hay jugadores registrados.'));
  } else {
    const jugadoresOrdenados = [...jugadores].sort((primero, segundo) => {
      const ordenPrimero = posicionesOrdenadas.indexOf(primero.posicion);
      const ordenSegundo = posicionesOrdenadas.indexOf(segundo.posicion);
      const posicionPrimero = ordenPrimero < 0 ? posicionesOrdenadas.length : ordenPrimero;
      const posicionSegundo = ordenSegundo < 0 ? posicionesOrdenadas.length : ordenSegundo;
      return posicionPrimero - posicionSegundo
        || primero.nombre.localeCompare(segundo.nombre, 'es');
    });
    for (const jugador of jugadoresOrdenados) {
      lista.append(crearElemento(
        'li',
        { 'data-testid': `jugador-seleccion-${seleccion.id}-${jugador.id}` },
        `${jugador.nombre} · ${jugador.posicion} · Edad: ${jugador.edad ?? 'pendiente'} años · Equipo: ${jugador.equipo || 'pendiente'} · Estado: ${formatearEstado(jugador.estado)}`
      ));
    }
  }
  return lista;
}

function crearTarjetaSeleccion(seleccion) {
  const tarjeta = crearElemento('article', {
    clase: 'tarjeta-seleccion',
    'data-testid': `tarjeta-seleccion-${seleccion.id}`
  });
  const resumen = `${seleccion.cantidad_jugadores} jugadores · Promedio de edad: ${formatearPromedio(seleccion.edad_promedio)}`;
  tarjeta.append(
    crearElemento('h3', { 'data-testid': `nombre-seleccion-${seleccion.id}` }, seleccion.nombre),
    crearElemento('p', { clase: 'resumen-seleccion', 'data-testid': `resumen-seleccion-${seleccion.id}` }, resumen)
  );
  if (seleccion.cantidad_jugadores !== 42) {
    tarjeta.append(crearElemento(
      'p',
      {
        clase: 'aviso-cantidad',
        role: 'status',
        'data-testid': `aviso-cantidad-seleccion-${seleccion.id}`
      },
      `Aviso: esta selección tiene ${seleccion.cantidad_jugadores} jugadores; se esperan 42.`
    ));
  }

  const detalle = crearElemento('details', {
    clase: 'detalle-nomina',
    'data-testid': `detalle-nomina-${seleccion.id}`
  });
  detalle.append(crearElemento(
    'summary',
    { 'data-testid': `btn-ver-nomina-${seleccion.id}` },
    `Ver nómina (${seleccion.cantidad_jugadores} jugadores)`
  ));
  const accionesDescarga = crearElemento('div', { clase: 'acciones-descarga' });
  accionesDescarga.append(
    crearElemento('a', {
      clase: 'boton-descarga',
      href: `${rutaApi}/selecciones/${seleccion.id}/descarga?formato=csv`,
      download: '',
      'aria-label': `Descargar nómina de ${seleccion.nombre} en CSV`,
      'data-testid': `descargar-csv-seleccion-${seleccion.id}`
    }, 'Descargar CSV'),
    crearElemento('a', {
      clase: 'boton-descarga',
      href: `${rutaApi}/selecciones/${seleccion.id}/descarga?formato=xlsx`,
      download: '',
      'aria-label': `Descargar nómina de ${seleccion.nombre} en Excel`,
      'data-testid': `descargar-excel-seleccion-${seleccion.id}`
    }, 'Descargar Excel')
  );
  detalle.append(accionesDescarga);
  detalle.addEventListener('toggle', async () => {
    if (!detalle.open || detalle.dataset.cargada || detalle.dataset.cargando) {
      return;
    }
    detalle.dataset.cargando = 'true';
    const estadoCargaAnterior = detalle.querySelector(`[data-testid="estado-carga-nomina-${seleccion.id}"]`);
    if (estadoCargaAnterior) {
      estadoCargaAnterior.remove();
    }
    const estadoCarga = crearElemento(
      'p',
      { 'data-testid': `estado-carga-nomina-${seleccion.id}` },
      'Cargando nómina...'
    );
    detalle.append(estadoCarga);
    try {
      const jugadores = await solicitar(`/jugadores?seleccion=${encodeURIComponent(String(seleccion.id))}`);
      estadoCarga.remove();
      detalle.append(crearListaJugadoresSeleccion(seleccion, jugadores));
      detalle.dataset.cargada = 'true';
    } catch (error) {
      estadoCarga.textContent = 'No se pudo cargar la nómina.';
      mostrarMensaje('error', error.message);
    } finally {
      delete detalle.dataset.cargando;
    }
  });
  tarjeta.append(detalle);

  const formulario = crearElemento('form', {
    clase: 'formulario-renombrar',
    'data-seleccion-id': String(seleccion.id),
    'data-testid': `formulario-renombrar-seleccion-${seleccion.id}`
  });
  const campo = crearElemento('div', { clase: 'campo' });
  const etiqueta = crearElemento('label', { for: `renombrar-seleccion-${seleccion.id}` }, 'Nuevo nombre');
  const entrada = crearElemento('input', {
    id: `renombrar-seleccion-${seleccion.id}`,
    name: 'nombre',
    type: 'text',
    maxlength: '100',
    required: 'required',
    value: seleccion.nombre,
    'data-testid': `input-renombrar-seleccion-${seleccion.id}`
  });
  campo.append(etiqueta, entrada);
  formulario.append(
    campo,
    crearElemento('button', { type: 'submit', 'data-testid': `btn-renombrar-seleccion-${seleccion.id}` }, 'Renombrar'),
    crearElemento('button', {
      type: 'button',
      clase: 'boton-peligro',
      'data-accion': 'eliminar-seleccion',
      'data-id': String(seleccion.id),
      'data-testid': `btn-eliminar-seleccion-${seleccion.id}`
    }, 'Eliminar selección')
  );
  tarjeta.append(formulario);
  return tarjeta;
}

function renderizarSelecciones() {
  const lista = document.getElementById('lista-selecciones');
  lista.replaceChildren(...seleccionesActuales.map(crearTarjetaSeleccion));
  document.getElementById('sin-selecciones').hidden = seleccionesActuales.length > 0;
  seleccionesRenderizadas = true;
  actualizarOpcionesSeleccion();
}

function renderizarJugadores() {
  renderizarTablaJugadores(document.getElementById('filas-jugadores'), jugadoresActuales, true);
  paginaJugadores = renderizarPaginacion(
    'paginacion-jugadores',
    totalJugadores,
    paginaJugadores,
    'jugadores',
    (nuevaPagina) => cargarPaginaJugadores(nuevaPagina).catch(manejarError)
  );
  document.getElementById('sin-jugadores').hidden = totalJugadores > 0;
}

function mostrarResultadosConsulta() {
  renderizarTablaJugadores(
    document.getElementById('resultados-busqueda'),
    resultadosConsultaActuales,
    false
  );
  paginaConsulta = renderizarPaginacion(
    'paginacion-consultas',
    totalResultadosConsulta,
    paginaConsulta,
    'consultas',
    (nuevaPagina) => cargarPaginaConsulta(nuevaPagina).catch(manejarError)
  );
  const estadoVacio = document.getElementById('sin-resultados-consultas');
  estadoVacio.textContent = consultaRealizada
    ? 'No se encontraron resultados.'
    : 'Presiona «Buscar» para consultar los jugadores.';
  estadoVacio.hidden = consultaRealizada && totalResultadosConsulta > 0;
}

function renderizarResultadosConsulta(resultado) {
  resultadosConsultaActuales = resultado.datos;
  totalResultadosConsulta = resultado.total;
  paginaConsulta = resultado.pagina;
  consultaRealizada = true;
  mostrarResultadosConsulta();
}

function cargarSelecciones(forzar = false) {
  if (seleccionesCargadas && !forzar) {
    return Promise.resolve(seleccionesActuales);
  }
  if (promesaCargarSelecciones) {
    return promesaCargarSelecciones;
  }
  promesaCargarSelecciones = solicitar('/selecciones?incluir_jugadores=false')
    .then((selecciones) => {
      seleccionesActuales = selecciones;
      seleccionesCargadas = true;
      seleccionesPendientesActualizacion = false;
      if (seleccionesRenderizadas) {
        renderizarSelecciones();
      } else {
        actualizarOpcionesSeleccion();
      }
      return selecciones;
    })
    .finally(() => {
      promesaCargarSelecciones = null;
    });
  return promesaCargarSelecciones;
}

async function cargarEstadisticas() {
  const boton = document.getElementById('btn-consultar-estadisticas');
  boton.disabled = true;
  boton.textContent = 'Cargando estadísticas...';
  try {
    const estadisticas = await solicitar('/estadisticas');
    renderizarEstadisticas(estadisticas);
    estadisticasCargadas = true;
  } finally {
    boton.disabled = false;
    boton.textContent = estadisticasCargadas ? 'Actualizar estadísticas' : 'Consultar estadísticas';
  }
}

async function refrescarVistasTrasCambio(actualizarSelecciones = false) {
  const tareas = [];
  const panelSeleccionesVisible = !document.getElementById('panel-selecciones').hidden;
  if (actualizarSelecciones || (seleccionesRenderizadas && panelSeleccionesVisible)) {
    tareas.push(cargarSelecciones(true));
  } else if (seleccionesCargadas) {
    seleccionesPendientesActualizacion = true;
  }
  if (jugadoresCargados || jugadoresPendientes) {
    tareas.push(cargarPaginaJugadores(1, true));
  }
  if (consultaRealizada || consultaPendiente) {
    tareas.push(cargarPaginaConsulta(1));
  }
  if (estadisticasCargadas) {
    tareas.push(cargarEstadisticas());
  }
  await Promise.all(tareas);
}

function crearParametrosConsulta(pagina) {
  const parametros = new URLSearchParams();
  const seleccion = document.getElementById('filtro-seleccion').value;
  const equipo = document.getElementById('filtro-equipo').value.trim();
  const posicion = document.getElementById('filtro-posicion').value;
  const texto = document.getElementById('filtro-texto').value.trim();
  if (seleccion) parametros.set('seleccion', seleccion);
  if (equipo) parametros.set('equipo', equipo);
  if (posicion) parametros.set('posicion', posicion);
  if (texto) parametros.set('texto', texto);
  parametros.set('pagina', String(pagina));
  parametros.set('limite', String(jugadoresPorPagina));
  return parametros;
}

async function cargarPaginaJugadores(pagina, forzar = false) {
  if (jugadoresPendientes && !forzar) {
    return null;
  }
  if (controladorJugadores) {
    controladorJugadores.abort();
  }
  const secuenciaActual = ++secuenciaJugadores;
  const controladorActual = new AbortController();
  controladorJugadores = controladorActual;
  jugadoresPendientes = true;
  const estadoCarga = document.getElementById('estado-carga-jugadores');
  if (!jugadoresCargados) {
    estadoCarga.hidden = false;
  }
  const restaurarPaginacion = bloquearPaginacion('paginacion-jugadores');
  try {
    const resultado = await solicitar(`/jugadores?pagina=${pagina}&limite=${jugadoresPorPagina}`, {
      signal: controladorActual.signal
    });
    if (secuenciaActual !== secuenciaJugadores) {
      return null;
    }
    jugadoresActuales = resultado.datos;
    totalJugadores = resultado.total;
    paginaJugadores = resultado.pagina;
    jugadoresCargados = true;
    renderizarJugadores();
    return resultado;
  } catch (error) {
    if (secuenciaActual !== secuenciaJugadores || error.name === 'AbortError') {
      return null;
    }
    throw error;
  } finally {
    if (secuenciaActual === secuenciaJugadores) {
      jugadoresPendientes = false;
      controladorJugadores = null;
      estadoCarga.hidden = true;
    }
    restaurarPaginacion();
  }
}

async function cargarPaginaConsulta(pagina) {
  if (controladorConsulta) {
    controladorConsulta.abort();
  }
  const secuenciaActual = ++secuenciaConsulta;
  const controladorActual = new AbortController();
  controladorConsulta = controladorActual;
  consultaPendiente = true;
  const restaurarPaginacion = bloquearPaginacion('paginacion-consultas');
  try {
    const parametros = crearParametrosConsulta(pagina);
    const resultado = await solicitar(`/jugadores?${parametros.toString()}`, {
      signal: controladorActual.signal
    });
    if (secuenciaActual !== secuenciaConsulta) {
      return null;
    }
    renderizarResultadosConsulta(resultado);
    return resultado;
  } catch (error) {
    if (secuenciaActual !== secuenciaConsulta) {
      return null;
    }
    throw error;
  } finally {
    if (secuenciaActual === secuenciaConsulta) {
      consultaPendiente = false;
      controladorConsulta = null;
    }
    restaurarPaginacion();
  }
}

async function buscarJugadores(evento) {
  evento.preventDefault();
  const formulario = evento.currentTarget;
  if (formulario.dataset.enviando === 'true') {
    return;
  }
  formulario.dataset.enviando = 'true';
  const boton = formulario.querySelector('button[type="submit"]');
  const filtros = Array.from(formulario.querySelectorAll('select, input'));
  const estadosAnteriores = filtros.map((filtro) => filtro.disabled);
  filtros.forEach((filtro) => {
    filtro.disabled = true;
  });
  boton.disabled = true;
  boton.textContent = 'Buscando...';
  resultadosConsultaActuales = [];
  totalResultadosConsulta = 0;
  paginaConsulta = 1;
  consultaRealizada = false;
  consultaPendiente = false;
  mostrarResultadosConsulta();
  try {
    const resultado = await cargarPaginaConsulta(1);
    if (resultado) {
      mostrarMensaje('exito', `Búsqueda completada: ${resultado.total} resultados.`);
    }
  } catch (error) {
    mostrarMensaje('error', error.message);
  } finally {
    filtros.forEach((filtro, indice) => {
      filtro.disabled = estadosAnteriores[indice];
    });
    boton.disabled = false;
    boton.textContent = 'Buscar';
    delete formulario.dataset.enviando;
  }
}

async function seleccionarPestana(boton) {
  const pestanas = document.querySelectorAll('[role="tab"]');
  for (const elemento of pestanas) {
    const activa = elemento === boton;
    elemento.setAttribute('aria-selected', String(activa));
    document.getElementById(elemento.getAttribute('aria-controls')).hidden = !activa;
  }
  try {
    if (!seleccionesCargadas || (boton.id === 'pestana-selecciones' && seleccionesPendientesActualizacion)) {
      await cargarSelecciones(seleccionesCargadas);
    }
    if (boton.id === 'pestana-selecciones' && !seleccionesRenderizadas) {
      renderizarSelecciones();
    }
    if (boton.id === 'pestana-jugadores' && !jugadoresCargados && !jugadoresPendientes) {
      await cargarPaginaJugadores(1);
    }
  } catch (error) {
    manejarError(error);
  }
}

function manejarError(error) {
  mostrarMensaje('error', error.message || 'Ocurrió un error. Inténtalo de nuevo.');
}

document.querySelectorAll('[role="tab"]').forEach((boton) => {
  boton.addEventListener('click', () => seleccionarPestana(boton));
});

document.getElementById('formulario-busqueda').addEventListener('submit', buscarJugadores);
document.getElementById('btn-consultar-estadisticas').addEventListener('click', async () => {
  try {
    await cargarEstadisticas();
  } catch (error) {
    manejarError(error);
  }
});

document.getElementById('btn-limpiar-busqueda').addEventListener('click', () => {
  document.getElementById('formulario-busqueda').reset();
  secuenciaConsulta += 1;
  if (controladorConsulta) {
    controladorConsulta.abort();
    controladorConsulta = null;
  }
  resultadosConsultaActuales = [];
  totalResultadosConsulta = 0;
  paginaConsulta = 1;
  consultaRealizada = false;
  mostrarResultadosConsulta();
  mostrarMensaje('exito', 'Filtros limpios. Presiona «Buscar» para consultar de nuevo.');
});

document.getElementById('formulario-crear-seleccion').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const formulario = evento.currentTarget;
  const restaurarFormulario = bloquearFormulario(formulario, 'Guardando...');
  if (!restaurarFormulario) return;
  try {
    const nombre = document.getElementById('nombre-seleccion').value;
    const resultado = await solicitar('/selecciones', {
      method: 'POST',
      body: JSON.stringify({ nombre })
    });
    formulario.reset();
    await informarCambioGuardado(`La selección ${resultado.nombre} fue creada.`, true);
  } catch (error) {
    manejarError(error);
  } finally {
    restaurarFormulario();
  }
});

document.getElementById('lista-selecciones').addEventListener('submit', async (evento) => {
  if (!evento.target.matches('form[data-seleccion-id]')) return;
  evento.preventDefault();
  const formulario = evento.target;
  const restaurarFormulario = bloquearFormulario(formulario, 'Guardando...');
  if (!restaurarFormulario) return;
  try {
    const id = formulario.getAttribute('data-seleccion-id');
    const nombre = formulario.elements.nombre.value;
    const resultado = await solicitar(`/selecciones/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ nombre })
    });
    await informarCambioGuardado(`La selección ahora se llama ${resultado.nombre}.`, true);
  } catch (error) {
    manejarError(error);
  } finally {
    restaurarFormulario();
  }
});

document.getElementById('lista-selecciones').addEventListener('click', async (evento) => {
  const boton = evento.target.closest('button[data-accion="eliminar-seleccion"]');
  if (!boton) return;
  const seleccion = seleccionesActuales.find((elemento) => elemento.id === Number(boton.dataset.id));
  if (!seleccion || !window.confirm(`¿Eliminar la selección ${seleccion.nombre} y todos sus jugadores?`)) return;
  const restaurarBoton = bloquearBoton(
    boton,
    'Eliminando...',
    boton.closest('.tarjeta-seleccion')
  );
  if (!restaurarBoton) return;
  try {
    await solicitar(`/selecciones/${seleccion.id}`, { method: 'DELETE' });
    await informarCambioGuardado(`La selección ${seleccion.nombre} y sus jugadores fueron eliminados.`, true);
  } catch (error) {
    manejarError(error);
  } finally {
    restaurarBoton();
  }
});

document.getElementById('formulario-crear-jugador').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const formulario = evento.currentTarget;
  const restaurarFormulario = bloquearFormulario(formulario, 'Guardando...');
  if (!restaurarFormulario) return;
  const datos = {
    seleccion_id: Number(document.getElementById('jugador-seleccion').value),
    nombre: document.getElementById('jugador-nombre').value,
    posicion: document.getElementById('jugador-posicion').value,
    edad: Number(document.getElementById('jugador-edad').value),
    equipo: document.getElementById('jugador-equipo').value
  };
  try {
    const resultado = await solicitar('/jugadores', { method: 'POST', body: JSON.stringify(datos) });
    formulario.reset();
    await informarCambioGuardado(`El jugador ${resultado.nombre} fue creado.`);
  } catch (error) {
    manejarError(error);
  } finally {
    restaurarFormulario();
  }
});

document.getElementById('filas-jugadores').addEventListener('click', async (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;
  const jugador = jugadoresActuales.find((elemento) => elemento.id === Number(boton.dataset.id));
  if (!jugador) return;
  if (boton.dataset.accion === 'editar') {
    const fila = boton.closest('tr');
    fila.querySelectorAll('button').forEach((control) => {
      control.disabled = true;
    });
    document.getElementById('id-edicion-jugador').value = String(jugador.id);
    document.getElementById('edad-edicion-jugador').value = String(jugador.edad ?? '');
    document.getElementById('equipo-edicion-jugador').value = jugador.equipo;
    document.getElementById('posicion-edicion-jugador').value = jugador.posicion;
    document.getElementById('panel-edicion-jugador').hidden = false;
    document.getElementById('edad-edicion-jugador').focus();
    return;
  }
  if (boton.dataset.accion === 'eliminar' && window.confirm(`¿Eliminar al jugador ${jugador.nombre}?`)) {
    const restaurarBoton = bloquearBoton(boton, 'Eliminando...', boton.closest('tr'));
    if (!restaurarBoton) return;
    try {
      await solicitar(`/jugadores/${jugador.id}`, { method: 'DELETE' });
      await informarCambioGuardado(`El jugador ${jugador.nombre} fue eliminado.`);
    } catch (error) {
      manejarError(error);
    } finally {
      restaurarBoton();
    }
  }
});

document.getElementById('formulario-editar-jugador').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const formulario = evento.currentTarget;
  const restaurarFormulario = bloquearFormulario(formulario, 'Guardando...');
  if (!restaurarFormulario) return;
  const id = document.getElementById('id-edicion-jugador').value;
  const datos = {
    edad: Number(document.getElementById('edad-edicion-jugador').value),
    equipo: document.getElementById('equipo-edicion-jugador').value,
    posicion: document.getElementById('posicion-edicion-jugador').value
  };
  try {
    const resultado = await solicitar(`/jugadores/${id}`, { method: 'PUT', body: JSON.stringify(datos) });
    formulario.closest('#panel-edicion-jugador').hidden = true;
    await informarCambioGuardado(`Se actualizaron los datos de ${resultado.nombre}.`);
    desbloquearFilaJugador(id);
  } catch (error) {
    manejarError(error);
  } finally {
    restaurarFormulario();
  }
});

document.getElementById('btn-cancelar-edicion').addEventListener('click', () => {
  desbloquearFilaJugador(document.getElementById('id-edicion-jugador').value);
  document.getElementById('panel-edicion-jugador').hidden = true;
});

cargarSelecciones().catch(manejarError);
mostrarResultadosConsulta();
