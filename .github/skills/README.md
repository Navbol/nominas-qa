# Skills de QA para Nóminas QA

Este directorio contiene el conocimiento especializado que los agentes deben cargar antes
de trabajar en pruebas del proyecto.

## Orden de carga recomendado

1. `playwright-gherkin`: skill maestro y reglas de gobernanza.
2. El skill especializado según la tarea:
   - `qa-analysis`;
   - `bdd-gherkin`;
   - `playwright-automation`;
   - `api-testing`;
   - `qa-data-audit`;
   - `qa-accessibility`;
   - `qa-security`;
   - `qa-evidence-reporting`.

Cuando se cargue el skill maestro, usar los módulos adicionales solo para ampliar el
alcance solicitado. No reemplazar las reglas comunes por reglas locales contradictorias.

## Catálogo

| Skill | Competencia |
|---|---|
| `playwright-gherkin` | Punto de entrada, contexto funcional, API, trazabilidad y supervisión humana |
| `qa-analysis` | Revisión de requisitos, técnicas de diseño, riesgos y criterios de salida |
| `bdd-gherkin` | Características y escenarios Gherkin en español |
| `playwright-automation` | Configuración Playwright, localizadores, datos aislados y estabilidad |
| `api-testing` | Contrato HTTP, persistencia, validación y errores |
| `qa-data-audit` | Integridad, limpieza y trazabilidad de datos |
| `qa-accessibility` | Teclado, semántica, foco, responsive y WCAG básica |
| `qa-security` | OWASP aplicado de forma segura y local |
| `qa-evidence-reporting` | Evidencia, defectos e informes reproducibles |

## Diferencias de responsabilidad

- El agente puede analizar, planificar, redactar y ejecutar pruebas.
- El agente no aprueba defectos críticos sin revisión humana.
- El agente no corrige código de producto dentro de una tarea QA, salvo autorización explícita.
- El agente no modifica datos fuente ni aplica mapeos automáticamente.
- El agente no realiza `git commit`, `git push` ni despliegues.
- El agente no cambia requisitos o interpreta ambigüedades sin confirmación humana.

## Resolución de contradicciones

Ante una diferencia entre documentos:

1. revisar `docs/PRD.md`;
2. revisar `README.md`;
3. verificar el comportamiento observable;
4. revisar el código solo para aclarar implementación;
5. registrar la contradicción;
6. pedir decisión humana.
