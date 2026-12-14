# Nóminas QA

Aplicación web local para consultar y administrar nóminas de selecciones de fútbol. Está pensada para practicar y automatizar pruebas de QA; no tiene cuentas, inicio de sesión ni servicios en la nube.

## Requisitos

- Node.js 18 o posterior.
- npm, que se instala junto con Node.js.

La aplicación guarda sus datos de trabajo en un archivo JSON local excluido de Git. `npm run seed` lo regenera de forma predecible a partir del CSV depurado.

## Instalación y ejecución

Desde la carpeta del proyecto:

```powershell
npm ci
npm run seed
npm start
```

Abre <http://localhost:3000> en el navegador. El servidor escucha solo en el equipo local.

Detén el servidor con `Ctrl+C`. Para volver al estado inicial antes de otra sesión de pruebas, ejecuta de nuevo:

```powershell
npm run seed
```

El comando `npm run seed` usa `data/clean/nominas_limpio.csv` si existe. Si falta, crea allí un CSV de ejemplo con tres selecciones y carga esos datos. Cada ejecución reemplaza la base local por el mismo estado inicial.

Para regenerar los archivos depurados y los informes desde el Excel original, ejecuta opcionalmente:

```powershell
npm run limpiar
```

Este comando no modifica `data/original/Nominas.xlsx`; sí reemplaza los archivos generados descritos abajo.

## Datos y proceso de limpieza

- `data/original/Nominas.xlsx` es el archivo fuente de la limpieza.
- `data/clean/nominas_limpio.csv` es el conjunto que carga `npm run seed`.
- `data/clean/nominas_limpio.xlsx` es la versión depurada en Excel.
- `data/clean/cuarentena.csv` conserva las filas apartadas o señaladas para revisión.
- `data/mapeo_selecciones.json` contiene correcciones aprobadas de nombres de selecciones.
- `data/mapeo_clubes.json` contiene correcciones de clubes aprobadas. Las sugerencias pendientes se guardan en `data/mapeo_clubes_revisar.csv` y no se aplican automáticamente.
- `reports/bitacora_cambios.csv` registra los cambios hechos por la limpieza y `reports/informe_calidad.md` resume sus resultados y advertencias.

`npm run limpiar` vuelve a generar los archivos depurados y los dos informes. Revisa las sugerencias de clubes antes de aprobar cambios en el mapeo. El informe de calidad describe el último resultado generado; puede quedar desactualizado hasta que vuelvas a ejecutar la limpieza.

## Funcionalidad

- **Consultas:** los resultados aparecen solo al pulsar **Buscar**; mientras se consulta, los filtros se bloquean y el botón muestra el estado de carga. Las estadísticas se solicitan al pulsar **Consultar estadísticas**. **Limpiar filtros** borra resultados y cancela una búsqueda en curso sin volver a consultar.
- **Selecciones:** ver el resumen, abrir la nómina y descargarla completa en CSV o Excel (.xlsx); crear, renombrar y eliminar selecciones.
- **Jugadores:** al abrir la pestaña se carga la primera página; consultar, crear, editar edad/equipo/posición o eliminar jugadores. Las tablas muestran 50 filas por página y permiten recorrer todos los registros.
- En **Selecciones**, abre **Ver nómina** para consultar todos los jugadores en orden de posición: Portero, Defensa, Volante y Delantero. Si hay varios en la misma posición, se ordenan alfabéticamente.
- Desde esa nómina, **Descargar CSV** o **Descargar Excel** genera un archivo con todos los jugadores de esa selección y las columnas jugador, selección, posición, edad, equipo y estado.
- En pantallas estrechas, la tabla muestra cada dato con su etiqueta para que el equipo y el estado no queden ocultos fuera del borde.
- Las selecciones que no tienen exactamente 42 jugadores muestran una advertencia; la aplicación permite guardarlas.
- Las reglas de validación se aplican tanto en la API como al guardar desde la interfaz.
- Las eliminaciones desde la interfaz piden confirmación.

## API local

Las rutas devuelven JSON. Los errores usan el formato `{ "error": "mensaje en español" }`.

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/selecciones` | Lista selecciones, cantidades, promedios y jugadores. Acepta `incluir_jugadores=false` para pedir solo resúmenes. |
| GET | `/api/selecciones/:id/descarga?formato=csv\|xlsx` | Descarga todos los jugadores de una selección en CSV o Excel (.xlsx). |
| POST | `/api/selecciones` | Crea una selección. Acepta opcionalmente una lista `jugadores`. |
| PUT | `/api/selecciones/:id` | Cambia el nombre de una selección. |
| DELETE | `/api/selecciones/:id` | Elimina la selección y sus jugadores. |
| GET | `/api/jugadores` | Lista jugadores y acepta `seleccion`, `equipo`, `posicion` y `texto`. Con `pagina` y `limite` devuelve solo esa página y el total; `limite` acepta hasta 100. |
| POST | `/api/jugadores` | Crea un jugador con `seleccion_id`, `nombre`, `posicion`, `edad` y `equipo`. |
| PUT | `/api/jugadores/:id` | Actualiza solo `edad`, `equipo` o `posicion`. |
| DELETE | `/api/jugadores/:id` | Elimina un jugador. |
| GET | `/api/estadisticas` | Devuelve jugadores más jóvenes y veteranos, promedio general y selecciones con menor/mayor promedio. |

Las rutas devuelven `200` al consultar o actualizar, `201` al crear, `400` ante datos inválidos, `404` cuando no existe el recurso y `409` ante nombres duplicados.

## Agentes de GitHub Copilot

El repositorio contiene agentes oficiales de Playwright en `.github/agents/`:

- `playwright-test-planner`: explora y diseña el plan de pruebas.
- `playwright-test-generator`: convierte escenarios aprobados en pruebas ejecutables.
- `playwright-test-healer`: reproduce fallos y repara selectores, sincronización o fixtures de pruebas.

La configuración MCP está en `.vscode/mcp.json`. Los agentes cuentan con límites
documentados y no sustituyen la revisión humana ni pueden aprobar cambios por sí mismos.

## Documentación y estructura

Los requerimientos y la lista de comprobaciones manuales están en [`docs/PRD.md`](docs/PRD.md). La base de trabajo local se guarda en `data/nominas.db.json`; está excluida de Git y se puede regenerar con `npm run seed`.

```text
src/
  almacen_json.js   Lectura y escritura del archivo de datos local
  csv.js            Lectura del CSV para la carga inicial
  servidor.js       Aplicación Express y API
public/
  index.html        Estructura accesible de la interfaz
  app.js            Interacciones y llamadas a la API
  estilos.css       Presentación adaptable
scripts/
  limpiar.js        Limpieza de las nóminas de origen
  operaciones_excel.js  Lectura y escritura local de archivos Excel
  seed.js           Restauración de los datos iniciales
  servidor-pruebas.js Servidor local aislado para Playwright
  ejecutar-tests.js Lanzador de pruebas y tablero
  reportero-playwright.js Generación de JSON, Markdown y logs
tests/
  casos Playwright UI y API
specs/
  planes de prueba aprobados
playwright.config.ts Configuración de Playwright
data/
  original/         Archivo Excel original, que no se modifica
  clean/            CSV/Excel depurados y filas en cuarentena
  mapeo_*.json      Correcciones aprobadas durante la limpieza
  mapeo_clubes_revisar.csv
                    Sugerencias de clubes pendientes de revisión humana
reports/
  bitacora_cambios.csv
                    Registro detallado de cambios hechos por la limpieza
  informe_calidad.md
                    Conteos, advertencias y resultado de la limpieza
docs/
  PRD.md            Requerimientos, criterios de aceptación y QA manual
```

## Validación

La lista de comprobaciones manuales está en [`docs/PRD.md`](docs/PRD.md).
La suite Playwright está configurada y se ejecuta localmente con `npm run test:e2e:terminal`.

### CI en GitHub Actions

El workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) ejecuta la suite
en cada push y en los pull requests dirigidos a `main`. También se puede iniciar
manualmente desde GitHub Actions. El workflow instala Node.js 22, las dependencias
y Chromium, ejecuta `npm run test:e2e:terminal` y guarda los reportes de Playwright
como artefacto durante 14 días.

Para iniciarlo manualmente con GitHub CLI, primero autentícate con `gh auth login`:

```powershell
gh workflow run ci.yml --ref main
gh run list --workflow ci.yml --branch main --limit 5
$runId = Read-Host "ID de ejecución mostrado por gh run list"
gh run watch $runId
```

El workflow actual valida CI; no publica ni despliega la aplicación. CD requiere
definir primero un destino de alojamiento y cómo persistir los datos JSON locales.

## Uso de los skills y agentes QA

El catálogo operativo está en [`.github/skills/README.md`](.github/skills/README.md).
El procedimiento para preparar el entorno, ejecutar Planner, Generator y Healer,
usar los skills especializados y entregar resultados al QA humano está en
[`docs/GUIA-PLAYWRIGHT-AGENTES.md`](docs/GUIA-PLAYWRIGHT-AGENTES.md).

Para una comprobación local básica:

```powershell
npm ci
npm run seed
npm start
```

Confirma que la aplicación abre en `http://localhost:3000` y que la carga inicial informa cuántas selecciones y jugadores restauró. `npm run seed` reemplaza la base de trabajo local; úsalo solo si quieres restaurar el estado inicial.

## Evidencias y tablero de Playwright

Ejecuta:

```powershell
npm run test:e2e
```

El comando ejecuta todas las pruebas, muestra el resumen en terminal y abre el
tablero HTML con los resultados. También genera:

- `reports/playwright-board.html`: tablero visual con resultados y fallos.
- `reports/playwright-resultados.json`: datos estructurados de la ejecución.
- `reports/playwright-resumen.md`: informe legible.
- `reports/logs/playwright.log`: registro cronológico de toda la ejecución.
- `reports/playwright-fallos.log`: detalle de fallos; se conserva mientras haya
  pruebas fallidas y se elimina automáticamente después de una ejecución aprobada.
- `test-results/`: capturas, trazas y contexto de fallos de Playwright.
- `playwright-report/`: reporte HTML oficial de Playwright.

Comandos adicionales:

```powershell
npm run test:e2e:terminal
npm run test:e2e:headed
npm run test:tablero
npm run test:evidencias:limpiar
```

`test:evidencias:limpiar` elimina únicamente reportes, logs y datos temporales
generados por Playwright. No elimina datos reales, código de producción ni archivos
fuente.

Tras una ejecución con fallos, conserva el tablero y los logs hasta revisar o
reparar el defecto. Después de corregir el problema, ejecuta de nuevo
`npm run test:e2e`; si pasa, se elimina automáticamente `playwright-fallos.log`.
Para conservar una ejecución histórica, copia antes los archivos de `reports/` y
`test-results/` a una ubicación aprobada por el equipo.
