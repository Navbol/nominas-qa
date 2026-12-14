import { test, expect } from '@playwright/test';
import { restaurarDatosPrueba } from './helpers';

const JSZip = require('jszip') as typeof import('jszip');

test.beforeEach(() => {
  // RF-11 / CA-11: restaurar la base temporal antes de cada contrato HTTP.
  restaurarDatosPrueba();
});

test('CP-013: consulta paginacion y valida limites', async ({ request }) => {
  // RF-09 / RN-04: comprobar respuesta 200, forma JSON y límites de pagina y limite.
  const paginaValida = await request.get('/api/jugadores?pagina=1&limite=1');
  expect(paginaValida.status()).toBe(200);
  await expect(paginaValida.json()).resolves.toMatchObject({
    pagina: 1,
    limite: 1,
    total: 2
  });

  const paginaInvalida = await request.get('/api/jugadores?pagina=0&limite=50');
  expect(paginaInvalida.status()).toBe(400);
  await expect(paginaInvalida.json()).resolves.toHaveProperty('error');

  const limiteInvalido = await request.get('/api/jugadores?pagina=1&limite=101');
  expect(limiteInvalido.status()).toBe(400);
  await expect(limiteInvalido.json()).resolves.toHaveProperty('error');
});

test('CP-013: rechaza edad, recurso inexistente y cambios prohibidos', async ({ request }) => {
  // CA-07 / CA-09 / CA-12: validar errores 400 y 404 sin dejar cambios persistidos.
  const edadInvalida = await request.post('/api/jugadores', {
    data: {
      seleccion_id: 1,
      nombre: 'Edad Invalida',
      posicion: 'Defensa',
      edad: 46,
      equipo: 'Club Uno'
    }
  });
  expect(edadInvalida.status()).toBe(400);

  const inexistente = await request.delete('/api/jugadores/999999');
  expect(inexistente.status()).toBe(404);

  const campoProhibido = await request.put('/api/jugadores/1', {
    data: { nombre: 'Nombre Cambiado' }
  });
  expect(campoProhibido.status()).toBe(400);
});

test('descarga la nómina completa de una selección en CSV y Excel', async ({ request }) => {
  const jugadorAdicional = await request.post('/api/jugadores', {
    data: {
      seleccion_id: 1,
      nombre: 'Jugador Extra',
      posicion: 'Defensa',
      edad: 24,
      equipo: 'Club Extra'
    }
  });
  expect(jugadorAdicional.status()).toBe(201);

  const csvResponse = await request.get('/api/selecciones/1/descarga?formato=csv');
  expect(csvResponse.status()).toBe(200);
  expect(csvResponse.headers()['content-type']).toContain('text/csv');
  expect(csvResponse.headers()['content-disposition']).toContain('nomina-argentina.csv');
  const csv = (await csvResponse.body()).toString('utf8').replace(/^\uFEFF/, '');
  expect(csv).toContain('"Ejemplo Uno"');
  expect(csv).toContain('"Jugador Extra"');
  expect(csv).not.toContain('"Ejemplo Dos"');

  const excelResponse = await request.get('/api/selecciones/1/descarga?formato=xlsx');
  expect(excelResponse.status()).toBe(200);
  expect(excelResponse.headers()['content-type']).toContain('spreadsheetml.sheet');
  expect(excelResponse.headers()['content-disposition']).toContain('nomina-argentina.xlsx');
  const libro = await JSZip.loadAsync(await excelResponse.body());
  const hoja = await libro.file('xl/worksheets/sheet1.xml')?.async('string');
  expect(hoja).toContain('Ejemplo Uno');
  expect(hoja).toContain('Jugador Extra');
  expect(hoja).not.toContain('Ejemplo Dos');

  expect((await request.get('/api/selecciones/1/descarga?formato=pdf')).status()).toBe(400);
  expect((await request.get('/api/selecciones/999/descarga?formato=csv')).status()).toBe(404);
});
