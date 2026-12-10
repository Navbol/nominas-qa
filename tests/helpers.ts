import fs from 'node:fs';
import path from 'node:path';

export const rutaDatosPrueba = path.resolve(__dirname, '..', '.test-data', 'nominas.db.json');

// Datos mínimos conocidos para obtener resultados deterministas y dependientes de estado.
export const datosIniciales = {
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

export function restaurarDatosPrueba() {
  fs.mkdirSync(path.dirname(rutaDatosPrueba), { recursive: true });
  fs.writeFileSync(rutaDatosPrueba, `${JSON.stringify(datosIniciales, null, 2)}\n`, 'utf8');
}
