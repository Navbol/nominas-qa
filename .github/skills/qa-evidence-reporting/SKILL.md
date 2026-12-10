---
name: qa-evidence-reporting
description: Habilidad para documentar ejecución QA, preparar evidencia reproducible, redactar defectos y emitir informes con riesgos, trazabilidad y decisiones humanas pendientes.
---

# Evidencia e informes QA

## Objetivo

Producir resultados que otro ingeniero pueda reproducir, auditar y revisar.

## Registro de ejecución

Incluir:

- fecha y hora;
- entorno;
- Node.js;
- npm;
- Playwright y navegador;
- base inicial;
- comando;
- código de salida;
- alcance;
- casos ejecutados;
- resultados;
- defectos;
- bloqueos;
- omisiones;
- evidencia.

## Estados

- `Aprobado`: el resultado esperado fue confirmado;
- `Reprobado`: existe una desviación reproducible;
- `Bloqueado`: el entorno impide ejecutar;
- `Omitido`: el alcance no se ejecutó y tiene una justificación;
- `Pendiente de revisión`: se requiere decisión humana.

No usar `Aprobado` si solo existe una captura sin verificar el resultado.

## Formato de defecto

```text
ID:
Título:
Requisito/regla:
Severidad sugerida:
Prioridad sugerida:
Precondiciones:
Datos de prueba:
Pasos:
Resultado esperado:
Resultado obtenido:
Evidencia:
Frecuencia:
Estado: Nuevo
```

No declarar severidad crítica o prioridad definitiva sin el criterio del QA responsable.

## Evidencia mínima

- salida o respuesta reproducible;
- estado inicial;
- pasos mínimos;
- código HTTP para API;
- captura o traza solo si aporta claridad;
- versión y entorno.

No adjuntar datos reales, secretos, nombres personales o archivos fuera del alcance.

## Informe breve

```markdown
# Informe de ejecución

## Alcance

## Estado inicial

## Entorno

## Casos ejecutados

| ID | Resultado | Evidencia | Observaciones |
|---|---|---|---|

## Defectos

## Riesgos

## Bloqueos y omisiones

## Pendiente de revisión humana

## Conclusión
```

## Criterios de conclusión

Cerrar solo si existe:

- alcance inequívoco;
- trazabilidad;
- datos reproducibles;
- resultado completo;
- evidencia suficiente;
- riesgos explícitos;
- decisión humana pendiente indicada.
