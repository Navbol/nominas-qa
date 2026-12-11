import { test, expect } from '@playwright/test';
import { restaurarDatosPrueba } from '../helpers';

test.beforeEach(() => {
  restaurarDatosPrueba();
});

test('CP-016: solicita todos los campos obligatorios al crear un jugador', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('pestana-jugadores').click();

  let solicitudesDeCreacion = 0;
  page.on('request', (solicitud) => {
    if (solicitud.method() === 'POST' && solicitud.url().endsWith('/api/jugadores')) {
      solicitudesDeCreacion += 1;
    }
  });

  const valoresValidos: Record<string, string> = {
    'input-seleccion-jugador': '1',
    'input-nombre-jugador': 'Jugador incompleto',
    'input-posicion-jugador': 'Volante',
    'input-edad': '20',
    'input-equipo': 'Club incompleto'
  };
  const campos = Object.keys(valoresValidos);

  for (const campoOmitido of campos) {
    for (const [id, valor] of Object.entries(valoresValidos)) {
      const control = page.getByTestId(id);
      if (id === campoOmitido) {
        if (id === 'input-seleccion-jugador' || id === 'input-posicion-jugador') {
          await control.selectOption('');
        } else {
          await control.fill('');
        }
        continue;
      }

      if (id === 'input-seleccion-jugador' || id === 'input-posicion-jugador') {
        await control.selectOption(valor);
      } else {
        await control.fill(valor);
      }
    }

    await page.getByTestId('btn-guardar-jugador').click();
    const validacion = await page.getByTestId(campoOmitido).evaluate((elemento) => {
      const control = elemento as HTMLInputElement | HTMLSelectElement;
      return {
        faltaValor: control.validity.valueMissing,
        mensaje: control.validationMessage
      };
    });

    expect(validacion.faltaValor).toBe(true);
    expect(validacion.mensaje.trim()).not.toBe('');
  }

  expect(solicitudesDeCreacion).toBe(0);
});
