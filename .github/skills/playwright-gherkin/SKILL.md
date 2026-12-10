---
name: playwright-gherkin
description: Base de conocimiento y procedimiento operativo para agentes de QA en Nóminas QA. Cubre análisis de requisitos, pruebas manuales y API, diseño BDD/Gherkin, automatización con Playwright, trazabilidad, datos de prueba, seguridad, calidad de datos y revisión humana.
---

# Skill de QA: Playwright, Gherkin y Nóminas QA

## Propósito

Este skill prepara a los agentes para trabajar como asistentes de QA sobre el proyecto
Nóminas QA. Su objetivo es mejorar el análisis, diseño, ejecución y documentación de las
pruebas sin sustituir la responsabilidad del QA humano.

El agente puede explorar, analizar, diseñar, ejecutar, informar y proponer ajustes.
Toda modificación definitiva, eliminación de datos, confirmación de defectos críticos,
decisión de despliegue y envío a Git requiere revisión y autorización humanas.

## Activación

Usar este skill cuando la tarea implique:

- revisar requisitos o criterios de aceptación;
- diseñar casos de prueba manuales, automatizados o API;
- escribir planes o escenarios Gherkin;
- generar, ejecutar o reparar pruebas Playwright;
- comprobar defectos, reproducibilidad o cobertura;
- auditar datos y resultados;
- preparar informes de pruebas;
- mantener la suite automatizada después de cambios de interfaz.

No usar este skill para modificar directamente la aplicación como parte de una corrección
de producto sin una tarea de implementación explícita y aprobada.

## Catálogo de habilidades del repositorio

Este skill es el punto de entrada. Para tareas especializadas, cargar también el skill
correspondiente y mantener las reglas comunes de este documento.

| Skill | Usar para |
|---|---|
| `playwright-gherkin` | Orquestación general QA, análisis, trazabilidad, Gherkin y automatización Playwright |
| `qa-analysis` | Revisión de requisitos, técnicas de diseño, riesgos y criterios de salida |
| `bdd-gherkin` | Redacción técnica de escenarios Gherkin ejecutables y mantenibles |
| `playwright-automation` | Configuración, selectores, fixtures, aislamiento de datos y ejecución E2E |
| `api-testing` | Contrato HTTP, validaciones, estados, persistencia y pruebas negativas |
| `qa-data-audit` | Calidad de datos, limpieza, normalización y trazabilidad de cambios |
| `qa-accessibility` | Navegación por teclado, semántica, foco, etiquetas, contraste y WCAG |
| `qa-security` | Riesgos OWASP aplicables en una prueba local autorizada |
| `qa-evidence-reporting` | Capturas, trazas, informes, defectos, conclusiones y criterios de revisión |

Si el entorno no carga varios skills a la vez, aplicar en esta unidad todas las secciones
relevantes del archivo especializado indicado. No cambiar el alcance ni inventar una
herramienta que no esté instalada.

## Fuentes obligatorias

Consultar y priorizar las fuentes en este orden:

1. `docs/PRD.md`: requisitos, reglas de negocio y criterios de aceptación vigentes.
2. `README.md`: ejecución, datos, arquitectura y comportamiento documentado.
3. Código de la aplicación:
   - `src/servidor.js`;
   - `src/almacen_json.js`;
   - `public/index.html`;
   - `public/app.js`.
4. Datos y calidad:
   - `data/original/Nominas.xlsx`;
   - `data/clean/`;
   - `data/mapeo_*.json`;
   - `reports/`.

Ante una contradicción, detener la decisión y reportar la discrepancia. No inventar reglas
que no estén respaldadas por una fuente. Registrar la fuente usada para cada conclusión
importante.

## Contexto técnico

- Aplicación local: `http://localhost:3000`.
- Stack: Node.js 18 o posterior, npm, Express 5, HTML, CSS y JavaScript sin framework.
- Persistencia: `data/nominas.db.json`.
- API REST en `/api`.
- Datos iniciales: `npm run seed`.
- Restablecimiento y limpieza:
  - `npm run seed` restaura el estado inicial;
  - `npm run limpiar` regenera los datos depurados e informes desde el Excel original.
- No hay autenticación, cuentas, Docker ni servicios en la nube.
- Los mensajes de la interfaz y la API deben estar en español.

No declarar una prueba aprobada si el servidor no está iniciado o si no pudo verificarse
el estado inicial con `npm run seed`.

## Modelo funcional

### Consultas

- Las tablas y estadísticas permanecen sin carga hasta solicitar una acción.
- `Buscar` combina los filtros `seleccion`, `equipo`, `posicion` y `texto`.
- `texto` busca en nombre del jugador, equipo y selección.
- Los resultados se paginan de 50 en 50.
- `Limpiar filtros` vacía resultados y filtros sin ejecutar otra búsqueda.
- Las estadísticas incluyen promedio general, menores, mayores y promedios mínimo y máximo
  por selección.
- Deben conservarse todos los empates.

### Selecciones

- Permite crear, renombrar, listar, eliminar y abrir nóminas.
- Los nombres deben ser únicos ignorando mayúsculas, tildes y espacios repetidos.
- Eliminar una selección elimina en cascada sus jugadores.
- Una selección debe generar advertencia si tiene menos o más de 42 jugadores.
- La advertencia no bloquea la operación.
- Las eliminaciones requieren confirmación en la interfaz.

### Jugadores

- Permite crear, listar, editar y eliminar jugadores.
- Campos requeridos: selección, nombre, posición, edad y equipo.
- Posiciones válidas: `Portero`, `Defensa`, `Volante`, `Delantero`.
- Edad: número entero entre 15 y 45, incluidos ambos límites.
- No se admite otro jugador con el mismo nombre dentro de la misma selección.
- Una actualización solo puede cambiar edad, equipo y posición.
- La edad ausente o fuera de rango no participa en promedios ni mínimos/máximos.

### API

- `GET /api/selecciones?incluir_jugadores=false`
- `POST /api/selecciones`
- `PUT /api/selecciones/:id`
- `DELETE /api/selecciones/:id`
- `GET /api/jugadores`
- `POST /api/jugadores`
- `PUT /api/jugadores/:id`
- `DELETE /api/jugadores/:id`
- `GET /api/estadisticas`

Respuestas esperadas:

- `200`: consulta o actualización correcta.
- `201`: creación correcta.
- `400`: datos inválidos.
- `404`: recurso inexistente.
- `409`: conflicto o duplicado.
- Cuerpo de error: `{ "error": "mensaje en español" }`.

## Flujo obligatorio de trabajo

### 1. Preparar el entorno

1. Confirmar que las dependencias estén instaladas.
2. Ejecutar `npm run seed`.
3. Ejecutar `npm start`.
4. Comprobar `http://localhost:3000`.
5. Registrar la versión exacta de Node.js, npm y Playwright usada.

Comandos base:

```powershell
npm ci
npm run seed
npm start
```

### 2. Analizar requisitos

Extraer:

- condiciones previas;
- acciones del usuario;
- datos válidos e inválidos;
- resultados esperados;
- mensajes;
- estados vacío, cargado y error;
- reglas de negocio;
- riesgos;
- criterios de salida.

Evaluar los requisitos con criterios de calidad: claridad, completitud, consistencia,
viabilidad y testabilidad.

Si falta información:

- marcar la ambigüedad;
- usar únicamente valores neutrales;
- no asumir comportamiento;
- pedir aclaración al QA humano antes de aprobar el requisito.

### 3. Diseñar la cobertura

Aplicar técnicas de diseño, según el riesgo:

- partición de equivalencia;
- análisis de valores límite;
- transición de estados;
- tablas de decisión;
- pruebas de exploración;
- pruebas negativas;
- pruebas de regresión;
- pruebas de paginación;
- pruebas de empates;
- pruebas de eliminación en cascada.

Priorizar primero:

1. carga inicial y navegación;
2. validaciones y reglas críticas;
3. CRUD de jugadores y selecciones;
4. filtros y paginación;
5. estadísticas;
6. accesibilidad y comportamiento adaptable;
7. seguridad básica y manejo de errores.

### 4. Crear trazabilidad

Usar identificadores consistentes:

- requisitos: `RF-XX`;
- reglas: `RN-XX`;
- criterios: `CA-XX`;
- casos: `CP-XX`;
- defectos: `BUG-XX`.

Mantener, como mínimo, esta matriz:

| Requerimiento | Técnica | Caso de prueba | Evidencia | Resultado |
|---|---|---|---|---|
| RF-04 | Valores límite | CP-004 | captura o salida | Pendiente/Aprobado/Reprobado |

Si no existe una herramienta de trazabilidad, documentar la matriz en un informe bajo
`reports/` sin crear archivos innecesarios fuera del alcance solicitado.

### 5. Redactar Gherkin

Los planes en `specs/` deben estar en español y usar Gherkin.

Plantilla:

```gherkin
# language: es
Característica: Validar la gestión de jugadores
  Como QA
  Quiero comprobar las reglas de creación de jugadores
  Para preservar la integridad de los datos

  Antecedentes:
    Dado que la aplicación está disponible en "http://localhost:3000"
    Y los datos locales fueron restaurados con "npm run seed"

  Escenario: Crear un jugador válido
    Dado que el usuario abre la pestaña "Jugadores"
    Cuando completa los campos con datos válidos
    Y pulsa "Guardar jugador"
    Entonces el sistema crea el jugador
    Y el jugador aparece en la lista

  Esquema del escenario: Rechazar edades inválidas
    Dado que el usuario abre la pestaña "Jugadores"
    Cuando escribe "<edad>" en el campo "Edad"
    Y completa el resto del formulario con datos válidos
    Y pulsa "Guardar jugador"
    Entonces el sistema rechaza el registro
    Y muestra un mensaje de error

    Ejemplos:
      | edad |
      | 14   |
      | 46   |
      | 15.5 |
      | texto |
      |      |
```

Cada escenario debe tener una sola intención principal, datos deterministas, un resultado
observable y prerequisitos claros.

No mezclar Gherkin narrativo con lenguaje de implementación. Los detalles de selectores
pertenecen a la prueba Playwright.

## Automatización con Playwright

### Reglas de localización

Preferir localizadores basados en:

1. `data-testid`;
2. roles y nombres accesibles;
3. etiquetas y relaciones semánticas;
4. texto visible, solo cuando sea estable;
5. selectores CSS o XPath como último recurso.

Ejemplos de pruebas existentes o previstos:

```text
[data-testid="pestana-jugadores"]
[data-testid="input-nombre-jugador"]
[data-testid="input-posicion-jugador"]
[data-testid="input-edad"]
[data-testid="input-equipo"]
[data-testid="btn-guardar-jugador"]
[data-testid="msg-error"]
[data-testid="tabla-jugadores"]
```

No usar XPath frágil para elementos que ya tienen `data-testid`, roles o etiquetas.
No seleccionar por estilos, índices visuales o textos temporales como carga o confirmación.

### Estructura recomendada

Conservar una separación clara:

```text
specs/
  *.md
tests/
  *.spec.ts
  fixtures/
  helpers/
reports/
```

Si el repositorio todavía no tiene Playwright configurado, no asumir que está instalado.
Registrar la dependencia faltante y solicitar aprobación antes de modificar el manifest.
Una configuración futura debe usar nombres, scripts y patrones compatibles con el
repositorio; no agregar frameworks distintos sin autorización.

### Buenas prácticas de Playwright

- usar `await expect(locator).toBeVisible()` o aserciones equivalentes;
- preferir esperas basadas en estado;
- evitar `waitForTimeout` salvo diagnóstico justificado;
- iniciar desde datos conocidos con `npm run seed`;
- detener solicitudes pendientes al limpiar o navegar;
- probar confirmaciones aceptadas y canceladas;
- verificar respuestas HTTP y DOM;
- validar errores visibles y de API;
- mantener pruebas aisladas e independientes;
- limpiar o restaurar datos al finalizar;
- ejecutar secuencialmente las pruebas que comparten estado;
- añadir capturas o trazas solo a fallos o evidencia necesaria.
- no usar datos personales reales ni información sensible.

### Pruebas API

Para pruebas API, verificar:

- método y ruta;
- código HTTP;
- forma JSON;
- mensajes en español;
- validaciones;
- cambios persistidos;
- eliminación en cascada;
- conflicto por duplicados;
- límites y paginación;
- recursos inexistentes.

No usar datos aleatorios sin control si afectan a cálculos o duplicados.

## Healer: reparación segura

Ante una prueba fallida:

1. reproducir el fallo;
2. revisar el mensaje y el estado de la página;
3. confirmar si el fallo corresponde a la aplicación o al test;
4. identificar el selector, dato o sincronización incorrecta;
5. aplicar el parche más pequeño posible;
6. volver a ejecutar la prueba afectada;
7. ejecutar una prueba de regresión relacionada;
8. reportar el motivo y los cambios realizados.

Aplicar parches sin supervisión solo a pruebas, selectores y esperas.
No modificar silenciosamente reglas de negocio o expectativas para hacer pasar una prueba.
Si la falla revela un posible defecto, conservar la evidencia y escalar al QA humano.

## Cobertura mínima recomendada

- Navegación por las tres pestañas.
- Idioma y título.
- Datos iniciales y restauración.
- Consulta sin filtros.
- Filtros individuales y combinados.
- Sin coincidencias.
- Limpiar filtros y cancelación de búsqueda.
- Paginación.
- Estadísticas generales.
- Empates de jóvenes y veteranos.
- Empates de promedios por selección.
- Edad 16 incluida y edades fuera de rango excluidas.
- Creación, renombrado y eliminación de selecciones.
- Nombres normalizados duplicados.
- Advertencia por cantidad distinta de 42.
- Creación válida e inválida de jugadores.
- Límites de edad: 14, 15, 45 y 46.
- Edades enteras y no enteras.
- Posiciones válidas e inválidas.
- Jugadores duplicados por selección.
- Actualización de edad, equipo y posición.
- Rechazo de cambios de nombre o selección en edición.
- Confirmaciones y cancelaciones.
- Eliminación en cascada.
- Errores `400`, `404`, `409` y desconexión del servidor.
- Accesibilidad básica: teclado, foco, etiquetas, roles y mensajes.

## Calidad de datos

Auditar:

- ortografía y nombres mal escritos;
- espacios iniciales, finales y dobles;
- mayúsculas inconsistentes;
- tildes y caracteres raros;
- posiciones fuera del catálogo;
- edades no enteras o fuera de rango;
- equipos duplicados con nomenclatura distinta;
- selección duplicada por normalización;
- jugadores duplicados dentro de una selección;
- valores faltantes.

No corregir datos en `Nominas.xlsx` ni aplicar mapeos automáticamente.
Las propuestas deben compararse con `mapeo_selecciones.json`,
`mapeo_clubes.json` y `mapeo_clubes_revisar.csv`. Toda corrección aprobada debe quedar
trazable en los archivos de limpieza o en el informe correspondiente.

Los nombres de jugadores ficticios no deben considerarse errores por no tener nombre de pila.
Los equipos reales no deben considerarse inválidos solo por variantes leves de escritura.

## Seguridad de bajo riesgo

Aplicar comprobaciones OWASP relevantes sin realizar pruebas destructivas:

- inyección en parámetros y texto libre;
- validación de entrada en API e interfaz;
- autorización, aunque el proyecto no tenga autenticación;
- exposición de datos innecesarios;
- manejo seguro de errores;
- integridad ante solicitudes duplicadas o concurrentes;
- configuración y secretos;
- confianza excesiva en datos enviados por el cliente;
- disponibilidad ante búsquedas o cargas grandes.

No probar denegación de servicio, exfiltración, fuerza bruta ni vulnerabilidades sobre
otros equipos. Solicitar autorización explícita para cualquier prueba fuera del alcance local.

## Evidencia y reporte

Cada ejecución debe incluir:

- fecha y hora;
- entorno y versión;
- estado inicial aplicado;
- requisitos y casos ejecutados;
- resultados `Aprobado`, `Reprobado`, `Bloqueado` o `Omitido`;
- defectos encontrados;
- pasos mínimos de reproducción;
- respuesta HTTP o evidencia de interfaz;
- capturas o trazas necesarias;
- riesgos pendientes;
- decisión humana requerida.

Formato breve de defectos:

```text
ID:
Título:
Severidad:
Prioridad:
Requisitos afectados:
Precondiciones:
Datos de prueba:
Pasos:
Resultado esperado:
Resultado obtenido:
Evidencia:
Estado: Nuevo
```

El agente no debe asignar una severidad definitiva sin criterios humanos. Puede sugerir una
clasificación, pero el QA humano debe confirmarla.

## Criterios de salida

No cerrar una tarea cuando:

- una falla sigue sin reproducirse o explicar;
- una prueba bloqueante no fue ejecutada;
- existe ambigüedad sobre el comportamiento esperado;
- el estado inicial no pudo restaurarse;
- faltan resultados o trazabilidad;
- se modificó código sin validación;
- persisten defectos críticos o altos;
- no existe evidencia suficiente.

Una tarea puede considerarse preparada para revisión humana cuando:

- el alcance está definido;
- los casos cubren los riesgos prioritarios;
- los datos están controlados;
- las pruebas pasaron o las fallas están documentadas;
- los cambios son mínimos y reversibles;
- la trazabilidad está completa;
- el informe identifica acciones pendientes y decisiones humanas.

## Gobernanza final

La responsabilidad del QA humano permanece obligatoria.
El agente no confirma defectos por sí solo, no aprueba cambios, no modifica datos fuente
sin autorización y no realiza `git commit`, `git push` ni despliegues.

El resultado esperado del agente es una recomendación verificable:

**evidencia → análisis → riesgo → opción → recomendación humana**.
