---
name: playwright-automation
description: Habilidad técnica para configurar y mantener pruebas Playwright E2E en Nóminas QA con datos aislados, localizadores resistentes, estabilidad y evidencia reproducible.
---

# Automatización Playwright

## Objetivo

Crear pruebas UI reproducibles, aisladas y mantenibles sin alterar código de producto ni
la base local de trabajo.

## Verificar antes de automatizar

- si Playwright está declarado en `package.json`;
- si existe `playwright.config.*`;
- si existe script de pruebas;
- si existe navegador descargado;
- si el puerto y la ruta de datos son configurables;
- si el servidor puede arrancar con datos temporales.

No inventar comandos o dependencias. Documentar faltantes y pedir autorización antes de
modificar el manifiesto.

## Aislamiento obligatorio

Antes de implementar una suite, preferir:

- puerto configurable mediante `PORT`;
- base de datos temporal mediante variable de entorno;
- servidor dedicado a las pruebas;
- datos conocidos y mínimos;
- limpieza al iniciar y finalizar;
- ejecución secuencial si se comparte estado.

No ejecutar `npm run seed` contra `data/nominas.db.json` durante pruebas que puedan borrar
datos locales del usuario. Restaurar `npm run seed` solo cuando esté explícitamente permitido
y sea el comportamiento deseado del entorno de pruebas.

## Localizadores

Orden:

1. `data-testid`;
2. roles y nombre accesible;
3. etiqueta asociada;
4. texto estable;
5. selector CSS simple;
6. XPath solo cuando no exista alternativa.

Ejemplo:

```ts
await page.getByTestId('pestana-jugadores').click();
await page.getByLabel('Nombre del jugador').fill('Rodríguez');
await page.getByTestId('btn-guardar-jugador').click();
await expect(page.getByTestId('msg-exito')).toBeVisible();
```

Evitar selectores por estructura visual, índices frágiles y textos de carga.

## Sincronización

Preferir:

- aserciones de Playwright;
- `expect(locator)`;
- estado de carga, botón o respuesta;
- navegación basada en URL o panel visible;
- `waitForResponse` solo si la interfaz no ofrece un estado observable.

Evitar sleeps arbitrarios.

## Fixtures

Mantener:

- usuarios o datos pequeños y ficticios;
- funciones de preparación y limpieza;
- identificadores nuevos por ejecución;
- estado conocido;
- servidor y página preparados por fixture;
- captura o traza al fallar.

No reutilizar IDs generados como supuestos entre pruebas. Consultar el estado real o
preparar datos deterministas.

## Configuración recomendada

En una configuración futura separar:

- `baseURL`;
- puerto;
- navegador;
- modo headless;
- trazas;
- capturas;
- video solo si aporta evidencia;
- workers;
- reintentos;
- salida.

Mantener trazas y capturas principalmente en fallos para evitar artefactos innecesarios.

## Flujos mínimos

- navegación;
- búsqueda y limpieza;
- combinaciones de filtros;
- paginación;
- creación y duplicado;
- edición permitida;
- eliminación y confirmación;
- cancelación de confirmación;
- estadísticas;
- adaptación móvil;
- mensajes y estados vacíos.

## Reproducibilidad

Una prueba fallida debe contener:

- comando usado;
- código de salida;
- navegador y versión;
- paso fallido;
- estado inicial;
- captura o traza;
- datos utilizados;
- resultado esperado y obtenido.

No ocultar fallos con reintentos extensos ni modificar aserciones para hacer pasar el test.
