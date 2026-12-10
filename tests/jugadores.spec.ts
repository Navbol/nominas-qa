import { test, expect } from '@playwright/test';
import { restaurarDatosPrueba } from './helpers';

test.beforeEach(() => {
  // RF-11 / CA-11: los casos de jugadores comparten datos iniciales deterministas.
  restaurarDatosPrueba();
});

test('CP-009: crea un jugador valido', async ({ page }) => {
  // RN-02 / RN-04 / CA-06: crear con selección, posición, edad y equipo válidos.
  await page.goto('/');
  await page.getByTestId('pestana-jugadores').click();

  await page.getByTestId('input-seleccion-jugador').selectOption('1');
  await page.getByTestId('input-nombre-jugador').fill('Jugador Prueba');
  await page.getByTestId('input-posicion-jugador').selectOption({ label: 'Volante' });
  await page.getByTestId('input-edad').fill('15');
  await page.getByTestId('input-equipo').fill('Club Prueba');
  await page.getByTestId('btn-guardar-jugador').click();

  await expect(page.getByTestId('msg-exito')).toContainText(/creado/i);
  await expect(page.getByTestId('tabla-jugadores')).toContainText('Jugador Prueba');
});

test('CP-009: rechaza edades fuera del rango', async ({ page }) => {
  // RN-04 / CA-07: 46 está fuera del límite superior 15–45 y no debe persistirse.
  await page.goto('/');
  await page.getByTestId('pestana-jugadores').click();

  await page.getByTestId('input-seleccion-jugador').selectOption('1');
  await page.getByTestId('input-nombre-jugador').fill('Edad Invalida');
  await page.getByTestId('input-posicion-jugador').selectOption({ label: 'Defensa' });
  await page.getByTestId('input-edad').fill('46');
  await page.getByTestId('input-equipo').fill('Club Uno');
  await page.getByTestId('btn-guardar-jugador').click();

  const rangoOverflow = await page.getByTestId('input-edad').evaluate(
    (input: HTMLInputElement) => input.validity.rangeOverflow
  );
  expect(rangoOverflow).toBe(true);
  await expect(page.getByTestId('tabla-jugadores')).not.toContainText('Edad Invalida');
});

test('CP-010: rechaza jugador duplicado normalizado', async ({ page }) => {
  // RN-05 / CA-08: impedir duplicados dentro de una selección con nombre normalizado.
  await page.goto('/');
  await page.getByTestId('pestana-jugadores').click();

  await page.getByTestId('input-seleccion-jugador').selectOption('1');
  await page.getByTestId('input-nombre-jugador').fill('Ejemplo Uno');
  await page.getByTestId('input-posicion-jugador').selectOption({ label: 'Portero' });
  await page.getByTestId('input-edad').fill('16');
  await page.getByTestId('input-equipo').fill('Club Uno');
  await page.getByTestId('btn-guardar-jugador').click();

  await expect(page.getByTestId('msg-error')).toContainText(/Ya existe|ya existe/);
});
