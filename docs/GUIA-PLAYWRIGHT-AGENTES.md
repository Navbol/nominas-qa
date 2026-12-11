# Guía para implementar pruebas Playwright y agentes QA

## Objetivo

Incorporar pruebas automatizadas de navegador para Nóminas QA, utilizar
la base de conocimiento versionada bajo `.github/skills/` y configurar, cuando
se autorice, agentes de Copilot para planificar, generar y reparar pruebas.

La aplicación actual es una web local con interfaz HTML/JavaScript, API Express
y persistencia en un archivo JSON. El proyecto incluye una suite Playwright,
agentes oficiales de Planner, Generator y Healer, skills especializados y reportes
automáticos. Los requerimientos y criterios funcionales están en [PRD.md](./PRD.md).

## Principios

- Automatizar primero recorridos de usuario importantes, no cada detalle visual.
- No modificar ni reemplazar los datos locales de trabajo durante las pruebas.
- El agente QA puede modificar especificaciones y pruebas, pero no código de
  producción.
- Todo resultado debe poder reproducirse con un comando y mostrar su salida.
- No probar autenticación: la aplicación no tiene cuentas ni inicio de sesión.

## Pasos

### 1. Elegir cómo usar Gherkin

Decidir una sola opción antes de instalar dependencias:

1. **Gherkin ejecutable (recomendado si el equipo exige archivos `.feature`):**
   usar `@cucumber/cucumber` para leer escenarios en español y Playwright para
   controlar el navegador. Los pasos de los archivos `.feature` se implementan
   en definiciones de pasos JavaScript.
2. **Menos herramientas:** usar Playwright Test y escribir títulos y pasos con
   `test.step` en español. Es sencillo de mantener, pero sus archivos no son
   Gherkin ejecutable.

No mantener el mismo caso completo en un `.feature`, en el PRD y en otro
documento manual. Elegir una fuente principal y enlazarla desde los demás.

Ejemplo de Gherkin en español:

```gherkin
# language: es
Característica: Búsqueda de jugadores

  Escenario: Filtrar jugadores por selección
    Dado que existen jugadores de prueba en dos selecciones
    Cuando busco los jugadores de una selección
    Entonces solo veo jugadores de esa selección
```

### 2. Aislar el servidor y los datos de prueba

Antes de automatizar, permitir que las pruebas configuren el puerto y la ruta
del archivo JSON de datos. Una opción es soportar `PORT` y
`NOMINAS_DATA_PATH`, conservando los valores actuales cuando no se definan.

Las pruebas deben crear una base temporal con datos pequeños y conocidos,
arrancar la aplicación con esa base y eliminarla al terminar. No ejecutar
`npm run seed` contra `data/nominas.db.json`: ese comando reemplaza la base de
trabajo. No depender de que existan selecciones o jugadores reales.

### 3. Crear el primer recorrido automatizado

Empezar con una búsqueda porque valida la interfaz, la comunicación con la API
y los datos mostrados. Después agregar:

1. Crear un jugador válido, volver a consultarlo y verificar que persiste.
2. Intentar crear un duplicado y verificar el mensaje y el estado de conflicto.
3. Eliminar una selección y comprobar que también desaparecen sus jugadores.
4. Consultar estadísticas y verificar empates cuando el conjunto de prueba los
   contenga.

Usar los `data-testid` ya existentes en la interfaz cuando sean apropiados; si
se agregan selectores, preferir roles y nombres accesibles antes que selectores
frágiles basados en estructura CSS.

### 4. Agregar el comando de pruebas

Instalar las dependencias de desarrollo correspondientes a la opción elegida y
descargar Chromium para Playwright. Añadir un comando claro, por ejemplo
`npm run test:e2e`, que arranque el servidor de pruebas, ejecute los escenarios
y cierre los procesos correctamente.

El comando debe fallar con código distinto de cero cuando falle una prueba.
Debe dejar evidencia útil, como el resumen de ejecución y capturas o trazas
cuando ocurra un error.

### 5. Documentar la estrategia QA

Mantener en este documento o en una estrategia QA enlazada:

- Requisitos para ejecutar las pruebas (Node.js y navegador Playwright).
- El comando oficial de pruebas.
- Cómo se prepara y limpia la base temporal.
- Qué recorridos cubre cada escenario.
- Criterios para aprobar y dónde se consultan los resultados.

No se requiere Docker para la arquitectura actual: la aplicación usa JSON local
y no depende de una base de datos o servicio externo.

### 6. Usar los skills existentes

Los skills ya están versionados bajo `.github/skills/`. El skill maestro
`playwright-gherkin/SKILL.md` explica:

- Cuándo usarlo y qué tipo de casos produce.
- Cómo leer el PRD y convertir criterios en escenarios comprobables.
- Convenciones Gherkin en español y ubicación de archivos.
- Cómo aislar los datos y ejecutar el comando oficial.
- Cómo seleccionar elementos de la interfaz.
- Qué archivos puede editar y cómo reportar fallos.
- Que no debe alterar código de producción ni usar la base de trabajo real.

### 7. Usar los agentes versionados

Los agentes ya están definidos bajo `.github/agents/`:

- `playwright-test-planner.agent.md`;
- `playwright-test-generator.agent.md`;
- `playwright-test-healer.agent.md`.

Cada agente debe:

- Tener como misión redactar, implementar o ejecutar pruebas QA dentro del
  alcance solicitado.
- Leer el PRD, el skill y las pruebas existentes antes de trabajar.
- Limitar sus cambios a documentación QA y pruebas.
- Ejecutar el comando oficial y reportar el código de salida, escenarios
  aprobados y fallidos, y cualquier brecha.
- Informar los defectos encontrados sin corregir la aplicación por su cuenta.

Al principio basta con un agente. Separar autoría y ejecución en agentes
distintos solo si el equipo necesita una revisión independiente.

### 8. Integrar en CI y mantener

El workflow `.github/workflows/ci.yml` ejecuta la suite con Chromium headless
en cada push y en pull requests dirigidos a `main`. También admite ejecución
manual desde GitHub Actions. Antes de integrar cambios, ejecutar localmente
`npm run test:e2e:terminal` y revisar el resultado de CI.

Mantener el conjunto corto y determinista; corregir selectores y datos de prueba
cuando cambie la interfaz, y actualizar el PRD y las pruebas juntos cuando cambien
los requisitos. El workflow actual es solo CI: no hay despliegue CD configurado.

## Criterios de terminado

- Existe un comando documentado que ejecuta las pruebas desde una instalación
  limpia.
- Las pruebas usan datos temporales y no modifican `data/nominas.db.json`.
- Los escenarios Gherkin, si se eligió esa opción, se ejecutan y no quedan solo
  como documentación.
- Hay al menos tres recorridos funcionales automatizados.
- Un fallo de prueba produce un resultado fallido reproducible.
- El skill y el agente respetan el límite entre pruebas QA y código de
  producción.

## Manual de uso operativo

Esta sección explica cómo usar los agentes una vez que el entorno está preparado.
Nóminas QA contiene agentes oficiales `.agent.md` bajo `.github/agents/` y
skills reutilizables bajo `.github/skills/`.

### 1. Preparar el entorno antes de cualquier agente

Ejecutar desde la raíz del repositorio:

```powershell
npm ci
npm run seed
npm start
```

Dejar `npm start` ejecutándose y abrir en el navegador:

<http://localhost:3000>

Para comprobar el resultado esperado:

- aparecen las pestañas Consultas, Selecciones y Jugadores;
- la carga inicial muestra el número restaurado de selecciones y jugadores;
- no se presenta ningún error de conexión.

Para detener el servidor:

```text
Ctrl+C
```

Antes de iniciar una sesión automatizada:

1. confirmar que el servidor está disponible;
2. decidir si se puede restaurar la base local con `npm run seed`;
3. indicar el alcance exacto al agente;
4. indicar qué archivos puede crear o modificar;
5. definir si se requieren pruebas UI, API o ambas;
6. definir si las pruebas deben ejecutarse en modo visible o headless.

No ejecutar `npm run seed` cuando el usuario necesita conservar datos locales que no
deben reemplazarse. Cuando sea necesario un aislamiento completo, primero configurar
una ruta temporal para los datos y un puerto distinto según la guía técnica.

### 2. Configurar Playwright Agents en VS Code

Si Playwright no está configurado, el primer paso es instalarlo y generar la
integración oficial. Desde la raíz del proyecto:

```powershell
npm install --save-dev @playwright/test
npx playwright install chromium
npx playwright init-agents --loop=vscode
```

El comando `init-agents` genera o actualiza los recursos necesarios para Planner,
Generator y Healer según el entorno de VS Code. Revisar los archivos creados antes
de utilizarlos y no aceptar cambios que excedan el alcance QA.

También puede consultarse la documentación oficial:

- <https://playwright.dev/docs/test-agents>
- <https://github.com/microsoft/playwright>

En GitHub Copilot en VS Code:

1. abrir el panel de Copilot Chat;
2. abrir el selector de agentes o modos;
3. seleccionar Planner, Generator o Healer cuando estén disponibles;
4. añadir el contexto necesario mediante los archivos abiertos o referencias;
5. enviar un prompt acotado;
6. revisar cada propuesta antes de ejecutarla o conservarla.

Cuando el entorno no ofrece tres agentes separados, usar un único chat y pedir
expresamente que siga las fases Planner, Generator y Healer del skill maestro.

#### MCP de Playwright Test

No es necesario configurar un MCP distinto para ejecutar Playwright desde una
terminal. `npm run test:e2e` utiliza directamente `@playwright/test`.

Sí es necesario activar el MCP `playwright-test` para que los agentes oficiales
Planner, Generator y Healer puedan controlar el navegador, inspeccionar snapshots,
ejecutar o depurar pruebas y modificar archivos desde sus herramientas. El proyecto
ya incluye la configuración de VS Code en `.vscode/mcp.json`.

Después de abrir o actualizar el proyecto:

1. abrir el panel MCP de VS Code;
2. comprobar que aparece `playwright-test`;
3. iniciar el servidor MCP si VS Code no lo inicia automáticamente;
4. aprobar el servidor la primera vez si VS Code solicita confianza;
5. reiniciar el chat o VS Code si el servidor no aparece en las herramientas;
6. comprobar que los agentes son visibles en `.github/agents/`.

El MCP no reemplaza `npx playwright test`: ambos deben existir. El MCP aporta
herramientas de interacción y diagnóstico a los agentes; Playwright Test aporta
la configuración, los resultados y la ejecución reproducible.

### 3. Usar el Planner

El Planner explora la aplicación y crea un plan legible de pruebas.

**Cuándo usarlo:**

- al iniciar una nueva cobertura;
- después de cambiar requisitos o interfaz;
- para identificar rutas, riesgos y casos faltantes;
- para producir el plan antes de generar código.

**Entrada mínima:**

- estado inicial disponible;
- URL `http://localhost:3000`;
- alcance funcional;
- riesgo o requisito prioritario.

**Prompt inicial recomendado:**

```text
Actúa como Planner para Nóminas QA.

Lee docs/PRD.md, README.md y el skill playwright-gherkin.
Inicia o usa la aplicación disponible en http://localhost:3000.
Restaura los datos solo si el usuario autorizó npm run seed.
Explora el alcance indicado: [alcance].
Diseña una estrategia priorizada con requisitos, reglas, casos positivos,
casos negativos, límites, API, accesibilidad y riesgos.

No modifiques archivos de producción ni la base local de trabajo.
Guarda el plan en specs/ con trazabilidad RF/RN/CA/CP.
Presenta primero la lista de casos y espera revisión humana antes de generar código.
```

**Resultado esperado:**

- descripción de recorrido;
- riesgo prioritario;
- prerequisitos;
- datos de prueba;
- casos Gherkin;
- trazabilidad;
- evidencia esperada;
- omisiones y dudas.

**Criterio para aprobar el plan:**

- cubre los riesgos críticos;
- no inventa reglas;
- tiene datos deterministas;
- distingue UI y API;
- referencia requisitos vigentes;
- incluye casos de límites y errores;
- deja claro qué requiere decisión humana.

### 4. Usar el Generator

El Generator toma un plan y crea pruebas Playwright ejecutables.

**Cuándo usarlo:**

- después de aprobar el plan del Planner;
- para implementar escenarios concretos;
- para convertir Gherkin en `.spec.ts`;
- para validar localizadores contra la interfaz real.

**Entrada mínima:**

- plan aprobado;
- configuración Playwright existente;
- reglas de aislamiento;
- alcance limitado.

**Prompt inicial recomendado:**

```text
Actúa como Generator para Nóminas QA.

Lee el plan aprobado en specs/[archivo], el PRD y playwright-automation.
Implementa únicamente los casos indicados en tests/.
Usa data-testid o roles accesibles antes que selectores frágiles.
Aísla los datos o usa fixtures temporales; no modifiques data/nominas.db.json
directamente ni uses npm run seed sin autorización.
Declara precondiciones, aserciones y limpieza de cada prueba.

No cambies código de producción.
No agregues dependencias no solicitadas.
Ejecuta solo las pruebas creadas y muestra el resultado.
Informe el resumen y las brechas que quedaron fuera.
```

**Resultado esperado:**

- archivos `.spec.ts`;
- localizadores válidos;
- fixtures o helpers mínimos;
- aserciones observables;
- captura o traza configurada para fallos;
- resumen de ejecución.

**Criterio para aprobar el código generado:**

- pasa de forma reproducible;
- no depende de datos externos;
- no contiene sleeps arbitrarios;
- usa nombres estables;
- limpia o restaura su estado;
- no incluye cambios de producción;
- conserva trazabilidad con el plan.

### 5. Usar el Healer

El Healer ejecuta pruebas, diagnostica fallos y aplica parches controlados.

**Cuándo usarlo:**

- cuando una prueba falla;
- cuando cambió el nombre o papel de un selector;
- para distinguir un fallo del test de un defecto de producto;
- para reducir flakiness comprobado.

**Prompt inicial recomendado:**

```text
Actúa como Healer para Nóminas QA.

Reproduce el fallo exacto indicado: [prueba o archivo].
Lee el plan y el PRD antes de cambiar expectativas.
Inspecciona el DOM, la respuesta HTTP y el estado inicial.
Clasifica el fallo como defecto de aplicación, defecto de prueba,
problema de sincronización o entorno.

Puedes cambiar únicamente selectores, esperas y fixtures de pruebas.
No cambies reglas de negocio ni esperas para forzar una aprobación.
Aplica el parche mínimo, ejecuta la prueba afectada y una regresión breve.
Informa el diagnóstico y muestra el diff para revisión humana.
```

**Resultado esperado:**

- causa reproducible;
- tipo de falla;
- cambio mínimo;
- resultado de la prueba afectada;
- resultado de regresión;
- evidencia;
- decisión humana si persiste el problema.

**Límite importante:**

El Healer no puede decidir por sí mismo que un defecto está corregido ni puede cambiar
la aplicación o los requisitos para que la prueba pase.

### 6. Usar los skills especializados

Además de Planner, Generator y Healer, cargar el skill especializado según la tarea.

| Necesidad | Skill recomendado | Prompt breve |
|---|---|---|
| Analizar requisitos o riesgos | `qa-analysis` | “Evalúa testabilidad, ambigüedad y riesgos antes de diseñar casos.” |
| Escribir Gherkin | `bdd-gherkin` | “Convierte los criterios CA en escenarios Gherkin trazables en español.” |
| Automatizar Playwright | `playwright-automation` | “Implementa datos aislados, fixtures y localizadores resistentes.” |
| Probar API | `api-testing` | “Verifica rutas, códigos HTTP, JSON y persistencia.” |
| Auditar datos | `qa-data-audit` | “Genera hallazgos sin modificar Nominas.xlsx ni los mapeos.” |
| Revisar accesibilidad | `qa-accessibility` | “Prueba teclado, foco, roles, etiquetas y responsive.” |
| Revisar seguridad local | `qa-security` | “Realiza solo pruebas OWASP autorizadas y no destructivas.” |
| Preparar informe | `qa-evidence-reporting` | “Produce evidencia reproducible y redacta el informe final.” |

Los skills forman conocimiento compartido. No deben activar cambios fuera del alcance
definido ni reemplazar el criterio humano.

### 7. Flujo completo recomendado

```text
1. Preparar servidor y datos
2. QA humano define alcance y autorización
3. qa-analysis identifica riesgos y ambigüedades
4. bdd-gherkin transforma criterios en Gherkin
5. Planner crea el plan y lo muestra
6. QA humano aprueba el plan
7. Generator implementa las pruebas aprobadas
8. QA humano revisa el diff
9. Ejecutar pruebas
10. Healer diagnóstica fallos de prueba
11. api-testing, accessibility o security amplían cobertura si corresponde
12. qa-evidence-reporting documenta resultados
13. QA humano aprueba defectos, cambios y envío a Git
```

No ejecutar todas las fases automáticamente si no existe autorización para:

- modificar archivos;
- reemplazar datos;
- instalar dependencias;
- abrir páginas externas;
- ejecutar pruebas destructivas;
- enviar cambios a Git.

### 8. Ejemplos de tareas habituales

#### Crear un plan de regresión

```text
Usa qa-analysis y playwright-gherkin.
Revisa docs/PRD.md.
Diseña una regresión para consultas, filtros, paginación y estadísticas.
Prioriza por riesgo.
Entrega solo specs/, sin generar código todavía.
```

#### Crear pruebas de una selección

```text
Usa bdd-gherkin y playwright-automation.
Implementa: crear selección, rechazar duplicado, renombrar y eliminar.
Escribe pruebas Playwright aisladas.
No cambies src/ ni public/.
Ejecuta la prueba y adjunta un resumen.
```

#### Ejecutar pruebas API

```text
Usa api-testing.
Verifica GET, POST, PUT y DELETE de selecciones y jugadores.
Comprueba 200, 201, 400, 404 y 409.
Usa datos temporales.
No ejecutes npm run seed sin autorización.
```

#### Revisar calidad de datos

```text
Usa qa-data-audit.
Compara los archivos depurados con los mapeos aprobados.
Genera propuestas de corrección en un informe.
No modifiques Nominas.xlsx ni data/nominas.db.json.
```

#### Documentar una ejecución

```text
Usa qa-evidence-reporting.
Genera un informe con entorno, alcance, casos, evidencia, defectos,
omisiones y decisiones pendientes.
No concluya como aprobado si existe una prueba bloqueante.
```

### 9. Comandos de ejecución

La suite oficial se ejecuta con el lanzador integrado:

```powershell
npm run test:e2e
npm run test:e2e:terminal
npm run test:e2e:headed
npm run test:tablero
npm run test:evidencias:limpiar
npx playwright test
npx playwright test tests/nombre.spec.ts
npx playwright test --trace on
npx playwright show-report
```

### 10. Interpretar resultados

- `Aprobado`: el resultado esperado quedó confirmado con evidencia.
- `Reprobado`: existe una desviación observable reproducible.
- `Bloqueado`: el entorno impide llegar al resultado.
- `Omitido`: el caso no se ejecutó y tiene una justificación.
- `Pendiente`: el resultado requiere criterio humano.

No calificar como aprobado una prueba que solo pasa una vez.
Repetir fallos intermitentes, registrar el entorno y preservar la evidencia.

### 11. Entrega al QA humano

Cada sesión debe entregar:

1. alcance solicitado;
2. archivos creados o modificados;
3. requisitos cubiertos;
4. casos ejecutados;
5. código HTTP y resultados UI;
6. pruebas aprobadas y fallidas;
7. defectos encontrados;
8. decisiones pendientes;
9. riesgos no cubiertos;
10. próximos pasos recomendados.

La revisión humana puede cerrar la tarea solo después de aprobar el alcance,
verificar el diff y confirmar que no hubo cambios no autorizados.

## Evidencias, logs y tablero

La ejecución local recomendada es:

```powershell
npm run test:e2e
```

Este comando ejecuta Playwright, conserva el código de salida de la suite y abre
`reports/playwright-board.html` al finalizar. El tablero contiene tarjetas con
totales, duración, estado de cada prueba y enlaces a capturas o trazas disponibles.

Artefactos generados:

| Archivo o carpeta | Uso |
|---|---|
| `reports/playwright-board.html` | Tablero visual para revisión humana |
| `reports/playwright-resultados.json` | Resultado estructurado |
| `reports/playwright-resumen.md` | Resumen reproducible |
| `reports/logs/playwright.log` | Registro cronológico de toda la ejecución |
| `reports/playwright-fallos.log` | Log detallado de fallos |
| `test-results/` | Capturas, trazas y contexto de fallos |
| `playwright-report/` | Reporte HTML oficial |
| `.test-data/` | Base JSON temporal eliminada al terminar |

Si una prueba falla, revisa primero el tablero y `playwright-fallos.log`. La prueba
debe reproducirse desde una base temporal conocida antes de reparar selectores,
sin modificar reglas de negocio ni datos reales.

Si la ejecución vuelve a pasar, `playwright-fallos.log` se elimina automáticamente.
Los resultados aprobados e históricos no deben conservarse indefinidamente sin una
decisión del equipo. Usa `npm run test:evidencias:limpiar` para retirar todos los
artefactos temporales cuando ya hayan sido revisados.
