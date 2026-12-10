---
name: qa-accessibility
description: Habilidad para auditar accesibilidad de Nóminas QA con navegación por teclado, semántica, foco, nombres accesibles, responsive design y criterios WCAG básicos.
---

# Accesibilidad

## Objetivo

Detectar barreras de uso en teclado y tecnologías asistivas sin interferir con reglas
funcionales de la aplicación.

## Alcance

Validar las pestañas Consultas, Selecciones y Jugadores, sus formularios, tablas,
mensajes, confirmaciones, paginación y estados de carga.

## Comprobaciones

### Navegación por teclado

- todos los controles operables tienen foco visible;
- el orden de foco sigue el recorrido visual;
- no existen trampas de foco;
- botones e enlaces tienen nombres claros;
- pestañas, formularios y diálogos admiten teclado;
- Escape o cancelación funcionan donde corresponda.

### Semántica

- existe un elemento `main`;
- el título principal describe la página;
- HTML declara `<html lang="es">`;
- controles tienen etiquetas o nombres accesibles;
- tablas tienen encabezados;
- pestañas usan semántica o ARIA correctamente;
- mensajes tienen `role=status` o `role=alert` apropiado;
- contenido oculto no aparece como visible.

### Foco

- al cambiar de pestaña, el foco no queda en un elemento oculto;
- al cerrar una edición, el foco vuelve a un punto lógico;
- el foco es visible aun con fondo claro u oscuro;
- los mensajes de error se anuncian o pueden localizarse fácilmente.

### Contraste y visual

Comprobaciones manuales:

- contraste del texto principal;
- contraste de estados y botones;
- estados deshabilitados claramente distinguibles;
- información no codificada solo por color;
- tablas legibles en pantallas estrechas;
- scroll no oculta controles importantes;
- sin pérdida de etiquetas ni acciones.

No afirmar conformidad WCAG completa solo con una prueba manual breve.

## Matriz sugerida

| Dimensión | Evidencia |
|---|---|
| Teclado | recorrido completo sin ratón |
| Semántica | roles, etiquetas y estructura |
| Foco | estado visible y gestión lógica |
| Responsive | comportamiento en ancho estrecho |
| Mensajes | anuncio y asociación con acción |
| Contraste | revisión visual o herramienta compatible |

## Herramientas

Usar solo herramientas instaladas o extensiones disponibles. No instalar paquetes ni
descargar componentes sin autorización.

Si se usa Playwright, combinar:

- navegación con teclado;
- inspectores de roles;
- capturas;
- revisión de atributos ARIA;
- pruebas responsivas.
