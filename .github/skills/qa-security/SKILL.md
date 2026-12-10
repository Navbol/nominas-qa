---
name: qa-security
description: Habilidad para revisar riesgos OWASP aplicables a Nóminas QA mediante pruebas de bajo riesgo, autorizadas y reproducibles sobre la aplicación local.
---

# Seguridad de pruebas QA

## Objetivo

Identificar riesgos básicos sin convertir las pruebas en ataques destructivos.

## Alcance permitido

Solo el servidor local indicado por el usuario, de forma no destructiva y con datos
temporales. No usar fuerza bruta, denegación de servicio, exfiltración ni vulnerabilidad
sobre terceros.

## Revisar OWASP

Priorizar:

1. Validación inadecuada de entrada.
2. Errores y mensajes que revelan información.
3. Integridad ante solicitudes inesperadas.
4. Confianza excesiva en datos enviados por el cliente.
5. Acceso o exposición fuera del alcance.
6. Configuración insegura.
7. Dependencias vulnerables conocidas.
8. Manejo inseguro de errores o datos.

Este proyecto no tiene autenticación. No inventar controles no implementados ni declarar
fallas de autorización que no correspondan al alcance real.

## Casos seguros

- texto largo;
- caracteres especiales;
- comillas, HTML y scripts como contenido;
- JSON mal formado;
- campos faltantes;
- tipos incorrectos;
- edades extremas;
- nombres con mayúsculas, tildes y espacios;
- rutas inexistentes;
- recursos ajenos o IDs inválidos;
- respuestas sin almacenamiento.

## Observables

- el servidor no ejecuta HTML enviado como contenido;
- no se produce script en la interfaz;
- el error no revela rutas internas, secretos o stack traces;
- la API rechaza datos inválidos;
- no se crea contenido duplicado;
- no se modifica un recurso no solicitado;
- no se rompe el estado inicial.

## Dependencias

Si se solicita revisión de dependencias:

- comprobar primero si existe lockfile;
- utilizar herramientas o scripts ya disponibles;
- registrar versiones;
- separar vulnerabilidades del alcance funcional;
- no actualizar paquetes sin tarea explícita.

## Reporte

Para un hallazgo incluir:

- ruta o componente;
- precondición;
- entrada segura usada;
- resultado observado;
- resultado esperado;
- impacto estimado;
- evidencia mínima;
- alcance confirmado;
- mitigación propuesta;
- autorización humana requerida.
