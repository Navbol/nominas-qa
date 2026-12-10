const fs = require('node:fs');
const path = require('node:path');
const { leerCsv } = require('../src/csv');
const { guardarDatos } = require('../src/almacen_json');

const raiz = path.resolve(__dirname, '..');
const rutaCsv = path.join(raiz, 'data', 'clean', 'nominas_limpio.csv');
const encabezados = ['Selección', 'Jugador', 'Posición', 'Edad', 'Equipo', 'Estado'];
const filasEjemplo = [
  encabezados,
  ['Argentina', 'Lucía Ejemplo', 'Portero', '27', 'Club del Sur', 'ok'],
  ['Argentina', 'Mateo Ejemplo', 'Defensa', '24', 'Club del Norte', 'ok'],
  ['Brasil', 'Ana Ejemplo', 'Volante', '25', 'Club Verde', 'ok'],
  ['Brasil', 'Pedro Ejemplo', 'Delantero', '22', 'Club Amarillo', 'ok'],
  ['Colombia', 'Sara Ejemplo', 'Portero', '29', 'Club Andino', 'ok'],
  ['Colombia', 'Diego Ejemplo', 'Delantero', '23', 'Club Cafetero', 'ok']
];

function normalizarClave(valor) {
  return String(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('es');
}

function textoLimpio(valor) {
  return String(valor == null ? '' : valor).replace(/\s+/g, ' ').trim();
}

function cargarCsv() {
  if (!fs.existsSync(rutaCsv)) {
    fs.mkdirSync(path.dirname(rutaCsv), { recursive: true });
    const contenido = filasEjemplo
      .map((fila) => fila.map((valor) => `"${String(valor).replace(/"/g, '""')}"`).join(','))
      .join('\r\n') + '\r\n';
    fs.writeFileSync(rutaCsv, contenido, 'utf8');
    console.log('No había un CSV de nóminas; se creó un ejemplo con tres selecciones.');
  }
  const filas = leerCsv(fs.readFileSync(rutaCsv, 'utf8').replace(/^\uFEFF/, ''));
  if (filas.length < 1 || filas[0].length !== encabezados.length) {
    throw new Error('El CSV de nóminas debe tener las columnas Selección, Jugador, Posición, Edad, Equipo y Estado.');
  }
  if (encabezados.some((nombre, indice) => filas[0][indice] !== nombre)) {
    throw new Error('Los encabezados del CSV de nóminas no coinciden con el formato esperado.');
  }
  return filas.slice(1).filter((fila) => fila.some((valor) => textoLimpio(valor) !== ''));
}

function crearDatosIniciales(filas) {
  const nombresPorClave = new Map();
  for (const fila of filas) {
    const nombre = textoLimpio(fila[0]);
    if (!nombre) {
      throw new Error('Hay una fila sin nombre de selección en el CSV.');
    }
    const clave = normalizarClave(nombre);
    if (!nombresPorClave.has(clave)) {
      nombresPorClave.set(clave, nombre);
    }
  }

  const nombres = Array.from(nombresPorClave.values()).sort((primero, segundo) => primero.localeCompare(segundo, 'es'));
  const selecciones = nombres.map((nombre, indice) => ({ id: indice + 1, nombre }));
  const idsPorClave = new Map(selecciones.map((seleccion) => [normalizarClave(seleccion.nombre), seleccion.id]));
  const jugadores = filas.map((fila, indice) => {
    const edadTexto = textoLimpio(fila[3]);
    const edad = /^\d+$/.test(edadTexto) ? Number(edadTexto) : null;
    const equipo = textoLimpio(fila[4]);
    const estadoCsv = textoLimpio(fila[5]);
    return {
      id: indice + 1,
      seleccion_id: idsPorClave.get(normalizarClave(textoLimpio(fila[0]))),
      nombre: textoLimpio(fila[1]),
      posicion: textoLimpio(fila[2]),
      edad,
      equipo,
      estado: edad === null || edad < 15 || edad > 45 || !equipo || estadoCsv === 'incompleto'
        ? 'incompleto'
        : 'ok'
    };
  });

  return { selecciones, jugadores };
}

try {
  const filas = cargarCsv();
  const datos = crearDatosIniciales(filas);
  guardarDatos(datos);
  console.log(`Base inicial restaurada: ${datos.selecciones.length} selecciones y ${datos.jugadores.length} jugadores.`);
} catch (error) {
  console.error(`No se pudieron cargar los datos iniciales: ${error.message}`);
  process.exitCode = 1;
}
