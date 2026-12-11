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
