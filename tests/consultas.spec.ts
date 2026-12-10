import { test, expect } from '@playwright/test';
import { restaurarDatosPrueba } from './helpers';

test.beforeEach(() => {
  // RF-11 / CA-11: cada caso empieza desde el mismo conjunto conocido.
  restaurarDatosPrueba();
});

test('CP-001: consulta estadisticas y conserva datos visibles bajo demanda', async ({ page }) => {
  // RF-03 / CA-03: las estadísticas deben mantenerse en espera hasta solicitarse.
  await page.goto('/');

  await expect(page.getByTestId('tabla-resultados-consultas')).toBeVisible();
  await expect(page.getByTestId('sin-resultados-consultas')).toContainText('Presiona');
  await expect(page.getByTestId('tarjetas-estadisticas')).toBeHidden();

  await page.getByTestId('btn-consultar-estadisticas').click();

  await expect(page.getByTestId('valor-estadistica-promedio-general')).toContainText('23');
  await expect(page.getByTestId('valor-estadistica-jugadores-mas-jovenes')).toContainText('Ejemplo Uno');
  await expect(page.getByTestId('valor-estadistica-jugadores-mas-veteranos')).toContainText('Ejemplo Dos');
  await expect(page.getByTestId('valor-estadistica-seleccion-menor-promedio')).toContainText('Argentina');
  await expect(page.getByTestId('valor-estadistica-seleccion-mayor-promedio')).toContainText('Colombia');
});

test('CP-002: combina filtros y limpia resultados', async ({ page }) => {
  // RF-04 / CA-02: los filtros seleccionados deben combinarse y la limpieza debe vaciar resultados.
  await page.goto('/');
  await page.getByTestId('pestana-consultas').click();

  await page.getByTestId('filtro-seleccion').selectOption('1');
  await page.getByTestId('filtro-posicion').selectOption({ label: 'Portero' });
  await page.getByTestId('filtro-equipo').fill('Club Uno');
  await page.getByTestId('filtro-texto').fill('Ejemplo');
  await page.getByTestId('btn-buscar-jugadores').click();

  await expect(page.getByTestId('filas-resultados-consultas')).toContainText('Ejemplo Uno');
  await expect(page.getByTestId('filas-resultados-consultas')).not.toContainText('Ejemplo Dos');

  await page.getByTestId('btn-limpiar-busqueda').click();
  await expect(page.getByTestId('filas-resultados-consultas')).toBeEmpty();
  await expect(page.getByTestId('sin-resultados-consultas')).toContainText('Presiona');
});

test('CP-002: muestra ausencia de resultados', async ({ page }) => {
  // RF-04 / CA-02: una búsqueda sin coincidencias debe mostrar un estado vacío claro.
  await page.goto('/');
  await page.getByTestId('filtro-texto').fill('No existe este jugador');
  await page.getByTestId('btn-buscar-jugadores').click();

  await expect(page.getByTestId('sin-resultados-consultas')).toContainText('No se encontraron resultados');
});
