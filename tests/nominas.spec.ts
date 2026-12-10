import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { datosIniciales, restaurarDatosPrueba, rutaDatosPrueba } from './helpers';

test.beforeAll(() => {
  // Preparar una vez el estado temporal que usa el servidor aislado de Playwright.
  fs.mkdirSync(path.dirname(rutaDatosPrueba), { recursive: true });
  fs.writeFileSync(rutaDatosPrueba, `${JSON.stringify(datosIniciales, null, 2)}\n`, 'utf8');
});

test.beforeEach(() => {
  // Evitar que la modificación de una prueba influya en la siguiente.
  fs.writeFileSync(rutaDatosPrueba, `${JSON.stringify(datosIniciales, null, 2)}\n`, 'utf8');
});

test('la aplicación abre y muestra las pestañas principales', async ({ page }) => {
  // CA-01 / RF-02: comprobar identidad, idioma funcional y navegación principal.
  await page.goto('/');

  await expect(page).toHaveTitle('Nóminas QA');
  await expect(page.getByRole('heading', { name: 'Nóminas QA', level: 1 })).toBeVisible();
  await expect(page.getByTestId('pestana-consultas')).toBeVisible();
  await expect(page.getByTestId('pestana-selecciones')).toBeVisible();
  await expect(page.getByTestId('pestana-jugadores')).toBeVisible();
});

test('la API rechaza una edad fuera de rango', async ({ request }) => {
  // RN-04: el servidor debe rechazar una edad 46 antes de persistir el jugador.
  const respuesta = await request.post('/api/jugadores', {
    data: {
      seleccion_id: 1,
      nombre: 'Edad Incorrecta',
      posicion: 'Defensa',
      edad: 46,
      equipo: 'Club Uno'
    }
  });

  expect(respuesta.status()).toBe(400);
  await expect(respuesta.json()).resolves.toMatchObject({
    error: 'La edad debe ser un número entero entre 15 y 45 años.'
  });
});

test('crea y elimina una selección sin dejar registros asociados', async ({ request }) => {
  // RN-07: crear recursos temporales y comprobar que la eliminación en cascada los limpia.
  const creada = await request.post('/api/selecciones', {
    data: {
      nombre: 'Selección temporal',
      jugadores: [
        {
          nombre: 'Jugador temporal',
          posicion: 'Volante',
          edad: 20,
          equipo: 'Club Temporal'
        }
      ]
    }
  });

  expect(creada.status()).toBe(201);
  const seleccion = await creada.json();

  const eliminada = await request.delete(`/api/selecciones/${seleccion.id}`);
  expect(eliminada.status()).toBe(200);

  const jugadores = await request.get('/api/jugadores');
  const datos = await jugadores.json();
  expect(datos.some((jugador: { nombre: string }) => jugador.nombre === 'Jugador temporal')).toBe(false);
});
