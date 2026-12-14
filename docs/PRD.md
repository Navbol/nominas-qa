# Nóminas QA

## Propósito y alcance

Aplicación local para gestionar las nóminas de selecciones de fútbol. Se usa como sistema bajo prueba para automatización de QA. No requiere cuentas, autenticación ni servicios en la nube. La interfaz se sirve en `http://localhost:3000` y usa Node.js, Express, HTML, CSS, JavaScript y almacenamiento local en JSON.

La carga inicial toma `data/clean/nominas_limpio.csv`. Si ese archivo no existe, `npm run seed` crea un CSV pequeño de ejemplo con tres selecciones. Cada ejecución de `npm run seed` restaura el mismo estado inicial.

## Modelo de datos

### Selecciones

- `id`: identificador numérico.
- `nombre`: nombre único, ignorando mayúsculas, tildes y espacios repetidos.

### Jugadores

- `id`: identificador numérico.
- `seleccion_id`: identificador de la selección.
- `nombre`: nombre obligatorio.
- `posicion`: Portero, Defensa, Volante o Delantero.
- `edad`: número entero entre 15 y 45.
- `equipo`: equipo o club obligatorio.
- `estado`: `ok` o `incompleto`; la carga inicial conserva el estado incompleto cuando faltan edad o equipo.

La persistencia JSON local representa estas dos tablas. Las selecciones y los jugadores conservan identificadores numéricos y `seleccion_id`.

## Requerimientos funcionales

### RF-01. Aplicación local en español

La aplicación debe iniciar con `npm start`, escuchar en `http://localhost:3000`, usar `<html lang="es">`, tener el título de pestaña «Nóminas QA» y mostrar «Nóminas QA» como encabezado principal.

### RF-02. Navegación por pestañas

La interfaz debe ofrecer las pestañas **Consultas**, **Selecciones** y **Jugadores**, con controles semánticos y atributos `data-testid` estables en español.

### RF-03. Consulta de estadísticas

La pestaña **Consultas** debe mostrar un botón para solicitar las estadísticas. Solo después de pulsarlo debe consultar y mostrar el promedio general de edad, todos los jugadores más jóvenes, todos los más veteranos y las selecciones con menor y mayor promedio de edad. Las listas deben incluir todos los casos empatados.

### RF-04. Búsqueda de jugadores

La tabla de resultados debe permanecer vacía hasta que se pulse **Buscar**. La búsqueda permite combinar los filtros `seleccion`, `equipo`, `posicion` y `texto`; el texto busca en el nombre del jugador, el equipo y la selección. Mientras se consulta, los filtros se bloquean y el botón indica que está buscando para evitar envíos repetidos o resultados de filtros distintos. La tabla muestra jugador, selección, posición, edad, equipo y estado, en páginas de hasta 50 registros. Cuando una búsqueda no tiene coincidencias, se muestra «No se encontraron resultados». **Limpiar filtros** borra los resultados, cancela una consulta pendiente y restablece los filtros sin iniciar otra consulta. La pestaña **Jugadores** carga su primera página al abrirse.

### RF-05. Gestión de selecciones

La pestaña **Selecciones** debe mostrar cada selección, su cantidad de jugadores y su promedio de edad. Al abrir la nómina de una selección, muestra todos sus jugadores con nombre, posición, edad, equipo y estado. Los jugadores se ordenan por posición (Portero, Defensa, Volante y Delantero), y alfabéticamente por nombre dentro de cada posición. Debe permitir crear, renombrar y eliminar selecciones. La interfaz solicita confirmación antes de eliminarlas.

### RF-06. Advertencia por cantidad de jugadores

Si una selección tiene menos o más de 42 jugadores, la interfaz muestra una advertencia no bloqueante. Se permite crear y conservar selecciones con cualquier cantidad de jugadores.

### RF-07. Gestión de jugadores

La pestaña **Jugadores** debe mostrar jugador, selección, posición, edad, equipo y estado, en páginas de hasta 50 registros; debe permitir crear jugadores en una selección existente, editar edad, equipo y posición, y eliminar jugadores. La interfaz solicita confirmación antes de eliminarlos.

### RF-08. API REST de selecciones

- `GET /api/selecciones`: devuelve `id`, `nombre`, `cantidad_jugadores`, `edad_promedio` y la lista `jugadores`. Acepta `incluir_jugadores=false` para omitir la lista y obtener resúmenes más ligeros.
- `POST /api/selecciones`: recibe `nombre` y opcionalmente `jugadores`; responde `201` al crear.
- `PUT /api/selecciones/:id`: renombra una selección.
- `DELETE /api/selecciones/:id`: elimina la selección y todos sus jugadores.

### RF-09. API REST de jugadores

- `GET /api/jugadores`: devuelve jugadores y acepta los filtros opcionales `seleccion`, `equipo`, `posicion` y `texto`. También acepta `pagina` y `limite` (de 1 a 100); si se usan, devuelve `{ datos, total, pagina, limite }`.
- `POST /api/jugadores`: crea un jugador con `seleccion_id`, `nombre`, `posicion`, `edad` y `equipo`.
- `PUT /api/jugadores/:id`: actualiza únicamente `edad`, `equipo` o `posicion`.
- `DELETE /api/jugadores/:id`: elimina un jugador.

### RF-10. API de estadísticas

`GET /api/estadisticas` devuelve `jugadores_mas_jovenes`, `jugadores_mas_veteranos`, `promedio_edad_general`, `selecciones_menor_promedio_edad` y `selecciones_mayor_promedio_edad`. Las listas conservan todos los empates.

### RF-11. Carga inicial repetible

`npm run seed` carga el CSV depurado, reemplaza el estado de trabajo anterior y asigna los mismos identificadores para los mismos datos. La base local se guarda en `data/nominas.db.json`.

### RF-12. Mensajes y respuestas HTTP

Los mensajes de interfaz, del servidor, de los scripts y de la API están en español. Los errores de API tienen forma `{ "error": "mensaje en español" }`. Se usan `200` para consultas y cambios correctos, `201` para creaciones, `400` para datos inválidos, `404` para recursos inexistentes y `409` para duplicados.

### RF-13. Descarga de nóminas

Al consultar la nómina de una selección, la interfaz debe ofrecer descargas en CSV y Excel (.xlsx). Ambos archivos contienen a todos los jugadores asociados a esa selección, sin limitarse a los registros visibles en pantalla, y las columnas Jugador, Selección, Posición, Edad, Equipo y Estado. El CSV debe abrir correctamente con caracteres en español.

`GET /api/selecciones/:id/descarga?formato=csv|xlsx` genera la descarga solicitada; responde `400` si el formato no es compatible y `404` si no existe la selección.

## Reglas de negocio

### RN-01. Nombre de selección

El nombre es obligatorio. No se admiten dos selecciones cuyo nombre coincida al ignorar mayúsculas, tildes y espacios repetidos.

### RN-02. Datos obligatorios del jugador

El jugador debe tener nombre, selección, posición permitida, edad válida y equipo.

### RN-03. Posiciones permitidas

Solo se aceptan Portero, Defensa, Volante y Delantero.

### RN-04. Edad válida

La edad debe ser un número entero entre 15 y 45, inclusive.

### RN-05. Nombre de jugador único por selección

No se pueden crear dos jugadores con el mismo nombre en la misma selección, ignorando mayúsculas, tildes y espacios repetidos.

### RN-06. Cantidad de jugadores por selección

Una selección puede tener más o menos de 42 jugadores. Esta condición genera una advertencia visual; no impide crearla ni modificarla.

### RN-07. Eliminación en cascada

Eliminar una selección elimina sus jugadores. La interfaz pide confirmación antes de enviar la eliminación.

### RN-08. Campos editables del jugador

Una actualización de jugador solo puede cambiar edad, equipo o posición. No puede cambiar el nombre ni la selección.

### RN-09. Edades faltantes en cálculos

Los jugadores sin una edad numérica válida o con una edad fuera de 15–45 no se incluyen en promedios ni en la búsqueda de edades mínima y máxima. Una edad de 16 años sí es válida y se incluye.

## Criterios de aceptación

### CA-01. Inicio y navegación

**Dado** que ejecuté `npm run seed` y `npm start`  
**Cuando** abro `http://localhost:3000`  
**Entonces** veo el título de pestaña y el encabezado «Nóminas QA», en español, con las pestañas Consultas, Selecciones y Jugadores.

### CA-13. Datos visibles al entrar

**Dado** que `npm run seed` cargó el CSV disponible  
**Cuando** abro la aplicación  
**Entonces** la tabla de consultas y las estadísticas permanecen sin cargar hasta que pulse sus botones; al abrir **Jugadores** puedo recorrer todos los registros por páginas, incluido el equipo y el estado de cada jugador, y al abrir una nómina veo también todos sus jugadores.

### CA-02. Búsqueda combinada

**Dado** que existen jugadores cargados  
**Cuando** filtro por selección, equipo, posición o texto, solos o combinados, y pulso **Buscar**  
**Entonces** veo únicamente las coincidencias, o «No se encontraron resultados» cuando la búsqueda queda vacía; al limpiar filtros, la tabla queda vacía hasta que vuelva a pulsar **Buscar**.

### CA-03. Estadísticas y empates

**Dado** que hay jugadores con edades válidas  
**Cuando** pulso **Consultar estadísticas**  
**Entonces** veo el promedio general, todos los más jóvenes, todos los más veteranos y las selecciones con promedios menor y mayor.

### CA-04. Selección nueva y nombre duplicado

**Dado** que escribo el nombre de una selección que no existe  
**Cuando** la guardo  
**Entonces** se crea y aparece en la lista; si repito su nombre cambiando mayúsculas o tildes, recibo un error en español y no se crea otra.

### CA-05. Advertencia de nómina

**Dado** que una selección tiene una cantidad distinta de 42 jugadores  
**Cuando** consulto la lista de selecciones  
**Entonces** veo cuántos jugadores tiene y la advertencia, sin que la aplicación bloquee la selección.

### CA-06. Crear jugador válido

**Dado** que elijo una selección existente y completo todos los campos correctamente  
**Cuando** guardo el jugador  
**Entonces** se crea y aparece en las listas correspondientes.

### CA-07. Validaciones del jugador

**Dado** que envío un nombre vacío, una posición no permitida, una edad no entera o fuera de 15–45, o un equipo vacío  
**Cuando** intento guardar el jugador  
**Entonces** no se guarda y recibo un mensaje claro en español.

### CA-08. Jugadores repetidos

**Dado** que ya existe un jugador con cierto nombre en una selección  
**Cuando** intento crear otro con el mismo nombre, incluso variando mayúsculas o tildes  
**Entonces** recibo un conflicto `409` con un error en español y no se duplica.

### CA-09. Editar jugador

**Dado** que abro la edición de un jugador  
**Cuando** cambio edad, equipo o posición y guardo  
**Entonces** esos valores se actualizan; si envío también el nombre o la selección, la API rechaza el cambio.

### CA-10. Confirmación y borrado en cascada

**Dado** que elijo eliminar un jugador o una selección desde la interfaz  
**Cuando** aparece la confirmación y la acepto  
**Entonces** se elimina el recurso; al eliminar una selección, también desaparecen sus jugadores.

### CA-11. Reinicio de datos

**Dado** que la base local tiene cambios de una ejecución anterior  
**Cuando** ejecuto `npm run seed`  
**Entonces** se restaura el mismo conjunto inicial de selecciones y jugadores.

### CA-12. Error de API

**Dado** que envío información inválida, repito un nombre o solicito un recurso inexistente  
**Cuando** consulto la API  
**Entonces** recibo el código `400`, `409` o `404` que corresponde y un JSON con un mensaje en español.

### CA-14. Orden y descarga de una nómina

**Dado** que consulto una selección con jugadores de varias posiciones

**Cuando** abro su nómina

**Entonces** veo todos los jugadores ordenados por Portero, Defensa, Volante y Delantero, con orden alfabético dentro de cada posición; puedo descargar todos los jugadores de esa selección en CSV o Excel (.xlsx), con las columnas Jugador, Selección, Posición, Edad, Equipo y Estado.

## Comprobaciones manuales

1. Ejecutar `npm run seed` y confirmar el número de selecciones y jugadores cargados.
2. Abrir la aplicación y verificar título, encabezado e idioma.
3. Consultar las estadísticas, incluidos los empates y el jugador de 16 años.
4. Buscar jugadores con cada filtro y combinar varios filtros.
5. Crear y renombrar una selección.
6. Intentar duplicar una selección cambiando mayúsculas o tildes.
7. Confirmar que una selección con una cantidad distinta de 42 muestra una advertencia y no se bloquea.
8. Crear un jugador válido y probar edad, posición, equipo y duplicados inválidos.
9. Editar edad, equipo y posición; comprobar que no se puede cambiar la selección.
10. Borrar jugadores y selecciones; aceptar las confirmaciones y comprobar la eliminación en cascada.
11. Abrir una nómina con varias posiciones y confirmar el orden Portero, Defensa, Volante y Delantero.
12. Descargar una nómina en CSV y Excel y comprobar que ambos archivos contienen todos los jugadores y sus columnas.
