---
name: api-testing
description: Habilidad para validar contratos HTTP de Nóminas QA, datos persistidos, códigos de estado, errores JSON, límites, paginación y reglas de negocio.
---

# Pruebas de API

## Objetivo

Comprobar la API REST de Nóminas QA independientemente de la interfaz y verificar que
los datos enviados producen cambios persistidos correctos.

## Contrato

Usar `docs/PRD.md` y `src/servidor.js` como fuentes.

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/selecciones` | Resúmenes o listas con jugadores |
| POST | `/api/selecciones` | Crear selección |
| PUT | `/api/selecciones/:id` | Renombrar selección |
| DELETE | `/api/selecciones/:id` | Eliminar selección y jugadores |
| GET | `/api/jugadores` | Buscar y paginar jugadores |
| POST | `/api/jugadores` | Crear jugador |
| PUT | `/api/jugadores/:id` | Editar campos permitidos |
| DELETE | `/api/jugadores/:id` | Eliminar jugador |
| GET | `/api/estadisticas` | Obtener estadísticas |

## Comprobaciones

Para cada operación verificar:

- código HTTP;
- método y ruta;
- contenido `application/json`;
- forma completa del JSON;
- campos omitidos o adicionales;
- mensajes en español;
- persistencia posterior;
- aislamiento respecto a la ejecución siguiente;
- recurso inexistente;
- entradas inválidas;
- duplicados normalizados;
- límites y paginación.

## Códigos

- `200`: consulta o modificación correcta;
- `201`: creación correcta;
- `400`: datos inválidos;
- `404`: recurso inexistente;
- `409`: conflicto o duplicado.

Errores esperados con forma:

```json
{ "error": "mensaje en español" }
```

No aceptar cadenas vacías o textos genéricos si el contrato exige un mensaje específico.

## Validaciones

### Selecciones

- nombre obligatorio;
- nombre único ignorando mayúsculas, tildes y espacios repetidos;
- eliminación en cascada;
- lista opcional de jugadores al crear.

### Jugadores

- nombre obligatorio;
- selección existente;
- posición permitida;
- edad entera entre 15 y 45;
- equipo obligatorio;
- nombre único dentro de la selección;
- actualización limitada a edad, equipo y posición.

### Jugadores y paginación

- filtros `seleccion`, `equipo`, `posicion` y `texto`;
- texto contra nombre, equipo y selección;
- `pagina` mayor o igual a 1;
- `limite` de 1 a 100;
- total y páginas consistentes;
- 50 filas por página en UI.

## Pruebas negativas

Incluir:

- cuerpo no JSON o nulo;
- campos omitidos;
- tipos incorrectos;
- selección inexistente;
- jugador inexistente;
- posición fuera del catálogo;
- edad decimal o fuera de rango;
- duplicados;
- página o límite inválidos;
- intento de editar nombre o selección.

## Persistencia

Después de crear, editar o eliminar:

1. repetir la consulta;
2. comprobar el recurso en otra lista;
3. comprobar dependencias afectadas;
4. reiniciar o preparar el estado;
5. verificar que no se dejaron datos temporales.
