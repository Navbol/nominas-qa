import { test, expect } from '@playwright/test';
import { restaurarDatosPrueba } from '../helpers';

test.beforeEach(() => {
  restaurarDatosPrueba();
});

test('CP-015: crea y busca nombres con caracteres especiales como texto literal', async ({ page }) => {
  const nombreSeleccion = "Selección Ñandú & <QA> - ' @#";
  const nombreJugador = "Jugador O'Neil á-ñ & <QA> @#";

  await page.goto('/');
  await page.getByTestId('pestana-selecciones').click();
  await page.getByTestId('input-nombre-seleccion').fill(nombreSeleccion);
  await page.getByTestId('btn-crear-seleccion').click();

  await expect(page.getByTestId('lista-selecciones')).toContainText(nombreSeleccion);
  await expect(page.getByTestId('msg-exito')).toContainText('fue creada');

  await page.getByTestId('pestana-jugadores').click();
  await page.getByTestId('input-seleccion-jugador').selectOption('1');
  await page.getByTestId('input-nombre-jugador').fill(nombreJugador);
  await page.getByTestId('input-posicion-jugador').selectOption('Volante');
  await page.getByTestId('input-edad').fill('20');
  await page.getByTestId('input-equipo').fill("Club <Uno> & O'Neil");
  await page.getByTestId('btn-guardar-jugador').click();

  await expect(page.getByTestId('msg-exito')).toContainText('fue creado');
  await expect(page.getByTestId('tabla-jugadores')).toContainText(nombreJugador);

  await page.getByTestId('pestana-consultas').click();
  await page.getByTestId('filtro-texto').fill(nombreJugador);
  await page.getByTestId('btn-buscar-jugadores').click();

  await expect(page.getByTestId('filas-resultados-consultas').locator('tr')).toHaveCount(1);
  await expect(page.getByTestId('filas-resultados-consultas')).toContainText(nombreJugador);
  await expect(page.getByTestId('msg-error')).toBeHidden();
});
