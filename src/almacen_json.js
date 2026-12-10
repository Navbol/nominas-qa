const fs = require('node:fs');
const path = require('node:path');

const rutaConfigurada = process.env.NOMINAS_DATA_PATH;
const rutaDatos = rutaConfigurada
  ? path.resolve(rutaConfigurada)
  : path.resolve(__dirname, '..', 'data', 'nominas.db.json');
let cacheLectura = null;

function validarDatos(datos) {
  if (!Array.isArray(datos.selecciones) || !Array.isArray(datos.jugadores)) {
    throw new Error('La base de datos local no tiene el formato esperado. Ejecuta npm run seed.');
  }
  return datos;
}

function cargarDatos() {
  if (!fs.existsSync(rutaDatos)) {
    throw new Error('No existe la base de datos. Ejecuta primero npm run seed.');
  }
  return validarDatos(JSON.parse(fs.readFileSync(rutaDatos, 'utf8')));
}

function cargarDatosLectura() {
  if (!fs.existsSync(rutaDatos)) {
    throw new Error('No existe la base de datos. Ejecuta primero npm run seed.');
  }
  const estadoArchivo = fs.statSync(rutaDatos);
  if (cacheLectura
    && cacheLectura.modificado === estadoArchivo.mtimeMs
    && cacheLectura.tamano === estadoArchivo.size
    && cacheLectura.identificador === estadoArchivo.ino) {
    return cacheLectura.datos;
  }
  cacheLectura = {
    modificado: estadoArchivo.mtimeMs,
    tamano: estadoArchivo.size,
    identificador: estadoArchivo.ino,
    datos: cargarDatos()
  };
  return cacheLectura.datos;
}

function guardarDatos(datos) {
  fs.mkdirSync(path.dirname(rutaDatos), { recursive: true });
  const rutaTemporal = `${rutaDatos}.tmp`;
  // El archivo temporal evita dejar la base a medio escribir si el proceso se interrumpe.
  fs.writeFileSync(rutaTemporal, `${JSON.stringify(datos, null, 2)}\n`, 'utf8');
  fs.renameSync(rutaTemporal, rutaDatos);
  cacheLectura = null;
}

module.exports = { cargarDatos, cargarDatosLectura, guardarDatos, rutaDatos };
