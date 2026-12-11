import { test, expect } from '@playwright/test';
import { restaurarDatosPrueba } from '../helpers';

test.beforeEach(() => {
  restaurarDatosPrueba();
});

test('CP-019: crea y elimina un jugador de una selección existente', async ({ page }) => {
  const nombreJugador = 'Jugador temporal para eliminar';

  await page.goto('/');
  await page.getByTestId('pestana-jugadores').click();
  await page.getByTestId('input-seleccion-jugador').selectOption('1');
  await page.getByTestId('input-nombre-jugador').fill(nombreJugador);
  await page.getByTestId('input-posicion-jugador').selectOption('Defensa');
  await page.getByTestId('input-edad').fill('24');
  await page.getByTestId('input-equipo').fill('Club temporal');
  await page.getByTestId('btn-guardar-jugador').click();

  await expect(page.getByTestId('msg-exito')).toContainText('fue creado');
  const filaJugador = page.getByTestId('filas-jugadores').locator('tr').filter({ hasText: nombreJugador });
  await expect(filaJugador).toHaveCount(1);

  page.once('dialog', (dialog) => dialog.accept());
  await filaJugador.getByRole('button', { name: 'Eliminar' }).click();

  await expect(filaJugador).toHaveCount(0);
});
