---
name: bdd-gherkin
description: Habilidad para convertir requisitos de Nóminas QA en escenarios Gherkin claros, en español, trazables y ejecutables o preparados para automatización.
---

# BDD y Gherkin

## Objetivo

Crear especificaciones ejecutables o planes legibles que describan comportamiento
observado, no implementación interna.

## Convenciones

- escribir en español;
- declarar `# language: es`;
- usar `Característica`, `Antecedentes`, `Escenario`, `Esquema del escenario`;
- mantener un comportamiento por escenario;
- preferir datos controlados;
- usar nombres visibles de pestañas y botones;
- enlazar cada escenario con su requisito o regla;
- evitar pasos que dependan de IDs internos, estilos o posiciones.

## Estructura recomendada

```gherkin
# language: es
Característica: <nombre>
  Como <rol>
  Quiero <acción>
  Para <beneficio>

  Antecedentes:
    Dado que la aplicación está disponible
    Y el estado inicial fue restaurado

  Escenario: <comportamiento observable>
    Dado que <precondición>
    Cuando <acción>
    Y <acción adicional>
    Entonces <resultado observable>
    Y <resultado adicional>
```

## Buenas prácticas

- usar `Dado` para precondiciones;
- usar `Cuando` para una acción del usuario;
- usar `Entonces` para una consecuencia verificable;
- usar `Y` solo cuando amplíe una etapa;
- evitar el detalle de HTML en Gherkin;
- no escribir “hace clic en el elemento CSS”;
- no mezclar varios casos independientes;
- reemplazar datos variables por ejemplos;
- separar escenarios positivos, negativos y límites.

## Escenarios de dominio

Cubrir al menos:

- creación y duplicado normalizado de selección;
- selección con 41, 42 y 43 jugadores;
- creación válida de jugador;
- edad límite 15 y 45;
- edad fuera de límite;
- posición inválida;
- jugador duplicado en la misma selección;
- edición permitida y prohibida;
- eliminación individual;
- eliminación en cascada;
- filtros individuales y combinados;
- sin resultados;
- limpieza de filtros;
- estadísticas y empates;
- paginación;
- cancelación de confirmación;
- estado vacío y error de API.

## Ejemplo con tabla

```gherkin
Escenario: Rechazar duplicados de selección
  Dado que existe una selección llamada "Colombia"
  Cuando intento crear "  COLUMBIA  "
  Entonces el sistema informa que el nombre ya existe
```

La normalización exacta de mayúsculas, tildes y espacios debe coincidir con el PRD
antes de automatizar el ejemplo.

## Traspaso a Playwright

Cada frase Gherkin debe tener una traducción observable:

- `Dado` → preparación o navegación;
- `Cuando` → interacción;
- `Entonces` → aserción visible o API;
- `Y` → continuación del mismo resultado.

No es necesario que Gherkin controle directamente Playwright. Puede existir como
documentación enlazada a pruebas `test.step`, si el equipo decide no usar ejecutor Cucumber.
