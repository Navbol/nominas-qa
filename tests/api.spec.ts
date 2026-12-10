import { test, expect } from '@playwright/test';
import { restaurarDatosPrueba } from './helpers';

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
