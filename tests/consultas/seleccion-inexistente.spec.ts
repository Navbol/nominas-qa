import { test, expect } from '@playwright/test';
import { restaurarDatosPrueba } from '../helpers';

test.beforeEach(() => {
  restaurarDatosPrueba();
});

test('CP-018: informa que no hay resultados para una selección inexistente', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('filtro-texto').fill('Selección Inexistente 9876');
  await page.getByTestId('btn-buscar-jugadores').click();

  await expect(page.getByTestId('sin-resultados-consultas')).toContainText('No se encontraron resultados');
  await expect(page.getByTestId('filas-resultados-consultas').locator('tr')).toHaveCount(0);
});
