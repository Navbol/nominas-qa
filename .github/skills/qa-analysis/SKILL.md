---
name: qa-analysis
description: Habilidad para revisar requisitos de Nóminas QA, evaluar calidad y testabilidad, aplicar técnicas de diseño de pruebas, priorizar riesgos y crear criterios de entrada y salida.
---

# QA: Análisis y diseño de pruebas

## Objetivo

Transformar requisitos en casos comprobables, riesgos visibles y una estrategia de
pruebas proporcionada al sistema bajo prueba.

## Entradas obligatorias

- `docs/PRD.md`;
- `README.md`;
- criterios de aceptación;
- interfaz o API observables;
- historial de defectos, si existe.

No comenzar desde una suposición visual. Toda regla nueva debe rastrearse a una fuente
o quedar marcada como ambigüedad.

## Revisar calidad de requisitos

Para cada requisito comprobar:

- claridad;
- completitud;
- consistencia;
- no ambigüedad;
- viabilidad;
- testabilidad;
- prioridad;
- trazabilidad;
- observable o resultado medible.

Clasificar hallazgos como:

- `Falta`: el comportamiento requerido no está definido;
- `Ambiguo`: admite más de una interpretación;
- `Contradictorio`: entra en conflicto con otro requisito;
- `No observable`: no existe una forma verificable de comprobarlo;
- `No trazable`: falta criterio o identificador;
- `Riesgo`: el requisito puede fallar pero no está confirmado como defecto.

## Técnicas recomendadas

### Partición de equivalencia

Dividir datos en clases válidas e inválidas independientes.

Ejemplo: edad de jugador:

- válida: 15, 16, 30, 45;
- inválida: menor de 15, mayor de 45, decimal, vacío, texto.

### Valores límite

Probar alrededor de los límites documentados:

- edad: 14, 15, 16, 44, 45 y 46;
- paginación: primera página, última página, cero resultados y límite máximo;
- longitud de nombre: vacío, mínimo válido, máximo permitido y exceso.

### Tablas de decisión

Usar combinaciones de filtros y estados:

- selección;
- equipo;
- posición;
- texto;
- existencia o ausencia de resultados;
- consulta limpia o cancelada.

### Transición de estados

Cubrir cambios completos:

`sin datos → creación → persistencia → consulta → edición → eliminación`;
`consulta abierta → carga → éxito/error/cancelación`.

### Exploración basada en riesgos

Crear sesiones breves con objetivos:

- CRUD;
- validaciones;
- cálculo de estadísticas;
- concurrencia local;
- navegación;
- persistencia;
- recuperación ante error.

Registrar charters breves:

```text
Explorar [función]
Con [datos y estado inicial]
Para descubrir [tipo de riesgo]
Sin modificar [datos o alcance prohibido]
```

## Matriz de riesgo

Priorizar con probabilidad e impacto:

| Probabilidad | Impacto | Acción |
|---|---|---|
| Alta | Alto | Automatizar o ejecutar primero |
| Alta | Medio | Automatizar si el flujo es estable |
| Baja | Alto | Ejecutar prueba manual dirigida |
| Baja | Medio/Bajo | Cubrir en regresión según capacidad |

Ejemplos de prioridad alta:

- validación de edad;
- duplicados normalizados;
- persistencia;
- eliminación en cascada;
- cálculos de estadísticas;
- paginación;
- filtros combinados.

## Trazabilidad

Una prueba debe declarar:

- requisito relacionado;
- regla afectada;
- datos;
- precondición;
- pasos;
- resultado esperado;
- evidencia;
- estado.

Usar un identificador único:

- `CP-001` para caso de prueba;
- `BUG-001` para defecto;
- `CA-001` para criterio de aceptación;
- `RF-001` para requisito;
- `RN-001` para regla.

## Criterios de entrada

No iniciar ejecución si:

- no existe estado inicial conocido;
- no hay servidor disponible;
- faltan requisitos críticos;
- los datos no están aislados;
- el caso no tiene resultado observable.

## Criterios de salida

Preparar para revisión humana solo cuando:

- los riesgos prioritarios estén cubiertos;
- las pruebas estén reproducibles;
- los defectos tengan evidencia;
- los datos sean controlados;
- los casos omitidos estén justificados;
- las dudas estén documentadas.
