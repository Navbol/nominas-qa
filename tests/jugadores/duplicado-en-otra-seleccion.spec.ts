import { test, expect } from '@playwright/test';
import { restaurarDatosPrueba } from '../helpers';

test.beforeEach(() => {
  restaurarDatosPrueba();
});

test('CP-014: permite el mismo nombre en selecciones distintas', async ({ page }) => {
  // RN-05 / CA-08: el nombre de jugador solo debe ser único dentro de la misma selección.
  await page.goto('/');
  await page.getByTestId('pestana-jugadores').click();

  await page.getByTestId('input-seleccion-jugador').selectOption('2');
  await page.getByTestId('input-nombre-jugador').fill('Ejemplo Uno');
  await page.getByTestId('input-posicion-jugador').selectOption('Volante');
  await page.getByTestId('input-edad').fill('20');
  await page.getByTestId('input-equipo').fill('Club Dos');
  await page.getByTestId('btn-guardar-jugador').click();

  await expect(page.getByTestId('msg-exito')).toContainText('fue creado');
  const coincidencias = page.getByTestId('filas-jugadores').locator('tr').filter({ hasText: 'Ejemplo Uno' });
  await expect(coincidencias).toHaveCount(2);
  await expect(coincidencias.filter({ hasText: 'Argentina' })).toHaveCount(1);
  await expect(coincidencias.filter({ hasText: 'Colombia' })).toHaveCount(1);
});
