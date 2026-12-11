import { test, expect } from '@playwright/test';
import { restaurarDatosPrueba } from '../helpers';

test.beforeEach(() => {
  restaurarDatosPrueba();
});

test('CP-017: muestra todos los jugadores al buscar sin filtros', async ({ page }) => {
  await page.goto('/');

  const filas = page.getByTestId('filas-resultados-consultas').locator('tr');
  await expect(filas).toHaveCount(0);
  await expect(page.getByTestId('sin-resultados-consultas')).toContainText('Presiona');

  await page.getByTestId('btn-buscar-jugadores').click();

  await expect(filas).toHaveCount(2);
  await expect(page.getByTestId('filas-resultados-consultas')).toContainText('Ejemplo Uno');
  await expect(page.getByTestId('filas-resultados-consultas')).toContainText('Ejemplo Dos');
});
