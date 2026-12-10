---
name: qa-data-audit
description: Habilidad para auditar la calidad de datos de Nóminas QA, comprobar reglas de integridad y limpiar propuestas sin alterar archivos fuente ni datos de trabajo sin aprobación.
---

# Auditoría de calidad de datos

## Objetivo

Comprobar la integridad de selecciones y jugadores, detectar anomalías y producir
propuestas de corrección trazables.

## Fuentes

- `data/original/Nominas.xlsx`;
- `data/clean/nominas_limpio.csv`;
- `data/clean/nominas_limpio.xlsx`;
- `data/clean/cuarentena.csv`;
- `data/mapeo_selecciones.json`;
- `data/mapeo_clubes.json`;
- `data/mapeo_clubes_revisar.csv`;
- `reports/informe_calidad.md`;
- `reports/bitacora_cambios.csv`.

No modificar el Excel original ni la base local de trabajo durante una auditoría,
a menos que la tarea lo solicite y exista autorización humana.

## Modelo de datos

### Selecciones

- `id`: identificador numérico;
- `nombre`: obligatorio y único;
- unicidad normalizada: mayúsculas, tildes y espacios repetidos;
- cantidad esperada: una advertencia si no tiene exactamente 42 jugadores;
- eliminación: elimina jugadores asociados.

### Jugadores

- `id`: identificador numérico;
- `seleccion_id`: selección existente;
- `nombre`: obligatorio;
- `posicion`: Portero, Defensa, Volante o Delantero;
- `edad`: entero entre 15 y 45;
- `equipo`: obligatorio;
- `estado`: `ok` o `incompleto`.

## Reglas de auditoría

Comprobar:

- campos obligatorios;
- espacios iniciales y finales;
- espacios dobles;
- mayúsculas inconsistentes;
- tildes y caracteres de control;
- nombres duplicados dentro de una selección;
- selecciones duplicadas tras normalizar;
- posiciones fuera del catálogo;
- edades vacías, decimales, no numéricas o fuera de rango;
- equipos duplicados con variantes de nomenclatura;
- identificadores faltantes o repetidos;
- registros huérfanos;
- cantidades por selección;
- promedios con edades excluidas fuera de rango.

No marcar como error que los nombres de jugadores sean apellidos ficticios o que no tengan
nombre de pila. No marcar como error que un club real tenga una variante leve de escritura
sin revisar el mapeo aprobado.

## Revisión de nomenclatura

Para clubes:

1. comparar contra `data/mapeo_clubes.json`;
2. revisar `data/mapeo_clubes_revisar.csv`;
3. comprobar variantes evidentes;
4. calcular una propuesta sin modificar el mapeo;
5. marcar la propuesta como pendiente de revisión humana.

Para selecciones:

1. comparar contra `data/mapeo_selecciones.json`;
2. aplicar únicamente correcciones aprobadas;
3. no crear una corrección implícita.

## Limpieza segura

`npm run limpiar` regenera los archivos depurados y informes. Es una operación que modifica
archivos generados, por lo que debe solicitarse y validarse como tarea autónoma.

No ejecutar limpieza para ocultar defectos o reducir registros sin explicar el motivo.
Conservar cuarentena y diferencias para revisión.

## Informe de hallazgos

| ID | Archivo/Fila | Campo | Hallazgo | Regla | Severidad sugerida | Acción propuesta |
|---|---|---|---|---|---|---|

Para cada propuesta incluir:

- valor original;
- valor normalizado o sugerido;
- evidencia;
- regla aplicada;
- frecuencia;
- impacto;
- decisión humana necesaria.

No aprobar ni aplicar cambios únicamente por inferencia. La corrección final requiere
revisión humana y trazabilidad en el archivo de mapeo o bitácora correspondiente.
