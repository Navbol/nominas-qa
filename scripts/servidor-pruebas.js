const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const puerto = 3100;
const raiz = path.resolve(__dirname, '..');
const rutaDatos = path.join(raiz, '.test-data', 'nominas.db.json');
const datosIniciales = {
  selecciones: [
    { id: 1, nombre: 'Argentina' },
    { id: 2, nombre: 'Colombia' }
  ],
  jugadores: [
    {
      id: 1,
      seleccion_id: 1,
      nombre: 'Ejemplo Uno',
      posicion: 'Portero',
      edad: 16,
      equipo: 'Club Uno',
      estado: 'ok'
    },
    {
      id: 2,
      seleccion_id: 2,
      nombre: 'Ejemplo Dos',
      posicion: 'Delantero',
      edad: 30,
      equipo: 'Club Dos',
      estado: 'ok'
    }
  ]
};

fs.mkdirSync(path.dirname(rutaDatos), { recursive: true });
fs.writeFileSync(rutaDatos, `${JSON.stringify(datosIniciales, null, 2)}\n`, 'utf8');

const servidor = spawn(process.execPath, [path.join(raiz, 'src', 'servidor.js')], {
  cwd: raiz,
  env: {
    ...process.env,
    PORT: String(puerto),
    NOMINAS_DATA_PATH: rutaDatos
  },
  stdio: 'inherit'
});

for (const señal of ['SIGINT', 'SIGTERM']) {
  process.on(señal, () => {
    servidor.kill(señal);
  });
}

servidor.on('exit', (codigo) => {
  process.exitCode = codigo === null ? 1 : codigo;
});
