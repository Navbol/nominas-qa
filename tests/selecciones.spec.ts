import { test, expect } from '@playwright/test';
import { restaurarDatosPrueba } from './helpers';

test.beforeEach(() => {
  restaurarDatosPrueba();
});

test('CP-005: crea una seleccion y rechaza su duplicado normalizado', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('pestana-selecciones').click();

  await page.getByTestId('input-nombre-seleccion').fill('Benín');
  await page.getByTestId('btn-crear-seleccion').click();
  await expect(page.getByTestId('lista-selecciones')).toContainText('Benín');

  await page.getByTestId('input-nombre-seleccion').fill('Benín');
  await page.getByTestId('btn-crear-seleccion').click();
  await expect(page.getByTestId('msg-error')).toContainText(/Ya existe|ya existe/);
  await expect(page.getByTestId('lista-selecciones').getByText('Benín', { exact: true })).toHaveCount(1);

  await page.getByTestId('input-nombre-seleccion').fill('  BENIN  ');
  await page.getByTestId('btn-crear-seleccion').click();
  await expect(page.getByTestId('msg-error')).toContainText(/Ya existe|ya existe/);
});

test('CP-006: renombra una seleccion y cancela eliminacion', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('pestana-selecciones').click();

  await page.getByTestId('input-renombrar-seleccion-1').fill('Argentina Renombrada');
  await page.getByTestId('btn-renombrar-seleccion-1').click();
  await expect(page.getByTestId('nombre-seleccion-1')).toHaveText('Argentina Renombrada');

  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByTestId('btn-eliminar-seleccion-1').click();
  await expect(page.getByTestId('nombre-seleccion-1')).toBeVisible();
});

test('CP-006: elimina una seleccion y sus jugadores', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('pestana-selecciones').click();

  page.once('dialog', (dialog) => dialog.accept());
  await page.getByTestId('btn-eliminar-seleccion-1').click();

  await expect(page.getByTestId('nombre-seleccion-1')).toBeHidden();
  await page.getByTestId('pestana-jugadores').click();
  await expect(page.getByTestId('tabla-jugadores')).not.toContainText('Ejemplo Uno');
});

test('muestra descargas CSV y Excel para la nómina consultada', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('pestana-selecciones').click();
  await page.getByTestId('btn-ver-nomina-1').click();
  await expect(page.getByTestId('lista-jugadores-seleccion-1')).toBeVisible();
  await expect(page.getByTestId('descargar-csv-seleccion-1')).toBeVisible();
  await expect(page.getByTestId('descargar-excel-seleccion-1')).toBeVisible();

  const descargaCsvPendiente = page.waitForEvent('download');
  await page.getByTestId('descargar-csv-seleccion-1').click();
  expect((await descargaCsvPendiente).suggestedFilename()).toBe('nomina-argentina.csv');

  const descargaExcelPendiente = page.waitForEvent('download');
  await page.getByTestId('descargar-excel-seleccion-1').click();
  expect((await descargaExcelPendiente).suggestedFilename()).toBe('nomina-argentina.xlsx');
});

test('ordena la nómina por portero, defensa, volante y delantero', async ({ page }) => {
  const jugadores = [
    { nombre: 'Alfa Delantero', posicion: 'Delantero' },
    { nombre: 'Bravo Volante', posicion: 'Volante' },
    { nombre: 'Zulu Defensa', posicion: 'Defensa' }
  ];
  for (const jugador of jugadores) {
    const respuesta = await page.request.post('/api/jugadores', {
      data: {
        seleccion_id: 1,
        ...jugador,
        edad: 24,
        equipo: 'Club de prueba'
      }
    });
    expect(respuesta.status()).toBe(201);
  }

  await page.goto('/');
  await page.getByTestId('pestana-selecciones').click();
  await page.getByTestId('btn-ver-nomina-1').click();
  const listado = page.getByTestId('lista-jugadores-seleccion-1');
  await expect(listado).toBeVisible();
  const jugadoresVisibles = await listado.locator('li').allTextContents();
  expect(jugadoresVisibles.map((jugador) => jugador.split(' · ')[1])).toEqual([
    'Portero',
    'Defensa',
    'Volante',
    'Delantero'
  ]);
});
