# Plan de pruebas Nóminas QA

## Application Overview

Plan integral y trazable para validar la aplicación local Nóminas QA en http://localhost:3000 mediante Playwright. La ejecución debe usar datos temporales aislados en el puerto 3100, sin modificar data/nominas.db.json ni código de producción. Prioriza navegación, filtros, paginación, estadísticas, CRUD, reglas de negocio, API, accesibilidad y evidencias reproducibles.

## Test Scenarios

### 1. Nóminas QA - Consultas

**Seed:** `tests/seed.spec.ts`

#### 1.1. CP-001. Mostrar datos iniciales solo al solicitar estadisticas

**File:** `tests/consultas/inicio-y-estadisticas.spec.ts`

**Steps:**
  1. Abrir http://127.0.0.1:3100/ y confirmar las pestañas Consultas, Selecciones y Jugadores.
    - expect: La página tiene título Nóminas QA.
    - expect: La tabla de consultas está vacía.
    - expect: Las estadísticas no muestran tarjetas antes de solicitarlas.
    - expect: Los filtros conservan sus valores iniciales.
  2. Pulsar Consultar estadísticas.
    - expect: Se muestran promedio general, jugadores jóvenes y veteranos, selección con menor promedio y selección con mayor promedio.
    - expect: Se conservan todos los empates cuando existan.
    - expect: La edad 16 se incluye en los cálculos.

#### 1.2. CP-002. Buscar por filtros individuales y combinados

**File:** `tests/consultas/filtros-combinados.spec.ts`

**Steps:**
  1. Abrir Consultas y seleccionar una selección, equipo, posición y texto válidos.
    - expect: Los controles muestran los datos disponibles.
    - expect: No se modifican resultados hasta pulsar Buscar.
  2. Pulsar Buscar.
    - expect: Solo aparecen registros que cumplen simultáneamente selección, equipo, posición y texto.
    - expect: El estado de carga bloquea filtros y el botón mientras consulta.
    - expect: No quedan coincidencias de filtros anteriores.
  3. Consultar combinaciones válidas y sin coincidencias.
    - expect: Sin coincidencias se muestra No se encontraron resultados.
    - expect: Cada filtro individual continúa funcionando.
  4. Pulsar Limpiar filtros.
    - expect: La tabla queda vacía.
    - expect: Los filtros vuelven a su estado inicial.
    - expect: No se ejecuta una nueva consulta.

#### 1.3. CP-003. Recorrer resultados por paginacion

**File:** `tests/consultas/paginacion.spec.ts`

**Steps:**
  1. Preparar más de 50 jugadores de prueba y pulsar Buscar sin filtros.
    - expect: Se muestran como máximo 50 registros.
    - expect: La paginación informa el total y la página actual.
    - expect: Los controles Anterior y Siguiente reflejan los límites.
  2. Avanzar hasta la última página y retroceder.
    - expect: Anterior y Siguiente quedan deshabilitados en sus límites.
    - expect: Los datos corresponden a la página solicitada.
    - expect: No aparecen registros repetidos entre páginas.

#### 1.4. CP-004. Conservar empates en estadisticas

**File:** `tests/consultas/empates-estadisticas.spec.ts`

**Steps:**
  1. Preparar datos con dos jugadores de edad minima, dos de edad maxima y promedios empatados.
    - expect: Los datos temporales contienen las edades y selecciones necesarias.
  2. Pulsar Consultar estadísticas.
    - expect: Se incluyen todos los jugadores empatados como jóvenes y veteranos.
    - expect: Se incluyen todas las selecciones con el promedio mínimo y todas las del máximo.
    - expect: Las edades fuera de 15 a 45 no participan.

### 2. Nóminas QA - Selecciones

**Seed:** `tests/seed.spec.ts`

#### 2.1. CP-005. Crear seleccion y rechazar nombre duplicado

**File:** `tests/selecciones/crear-duplicado.spec.ts`

**Steps:**
  1. Abrir Selecciones y escribir un nombre nuevo.
    - expect: El campo admite texto y el botón queda disponible.
  2. Pulsar Crear selección.
    - expect: La selección aparece en la lista.
    - expect: La cantidad inicial es cero.
    - expect: Se muestra la advertencia de cantidad distinta de 42.
  3. Intentar crear otra selección con mayúsculas, tildes o espacios repetidos equivalentes.
    - expect: La API responde 409.
    - expect: La interfaz muestra un mensaje en español.
    - expect: No se crea otra selección.

#### 2.2. CP-006. Renombrar seleccion y confirmar eliminacion

**File:** `tests/selecciones/renombrar-eliminar.spec.ts`

**Steps:**
  1. Elegir una selección conocida y renombrarla.
    - expect: El nuevo nombre se persiste.
    - expect: La nómina mantiene sus jugadores asociados.
    - expect: No hay duplicado con otra selección.
  2. Cancelar la eliminación y luego confirmar.
    - expect: Cancelar conserva la selección y sus jugadores.
    - expect: Confirmar elimina la selección y todos sus jugadores.
    - expect: La operación pide confirmación antes de enviar la solicitud.

#### 2.3. CP-007. Ordenar y descargar una nómina

**Files:** `tests/selecciones.spec.ts`, `tests/api.spec.ts`

**Steps:**
  1. Pulsar Ver nómina en una selección con jugadores.
    - expect: Se muestran todos los jugadores asociados, con nombre, posición, edad, equipo y estado.
    - expect: El orden por posición es Portero, Defensa, Volante y Delantero; los nombres dentro de cada posición quedan en orden alfabético.
    - expect: Las edades y equipos ausentes se representan como incompletos si aplica.
  2. Descargar la nómina en CSV y Excel (.xlsx).
    - expect: Cada archivo incluye todos los jugadores de la selección y las columnas Jugador, Selección, Posición, Edad, Equipo y Estado.
    - expect: No se incluyen jugadores de otras selecciones.
    - expect: Los nombres de archivo y tipos de contenido corresponden al formato solicitado.
  3. Abrir una selección sin jugadores.
    - expect: Se muestra el estado vacío correspondiente.
    - expect: No se muestran jugadores de otras selecciones.

#### 2.4. CP-008. Validar advertencia de cantidad de jugadores

**File:** `tests/selecciones/advertencia-cantidad.spec.ts`

**Steps:**
  1. Crear o preparar selecciones con 41, 42 y 43 jugadores.
    - expect: Las tres selecciones permanecen válidas y se pueden guardar.
  2. Consultar su resumen.
    - expect: Las selecciones con 41 o 43 muestran advertencia no bloqueante.
    - expect: La selección con 42 no muestra advertencia por cantidad.
    - expect: La cantidad mostrada coincide con el listado.

### 3. Nóminas QA - Jugadores

**Seed:** `tests/seed.spec.ts`

#### 3.1. CP-009. Crear jugador valido y rechazar datos invalidos

**File:** `tests/jugadores/crear-validaciones.spec.ts`

**Steps:**
  1. Completar selección, nombre, posición, edad y equipo con datos válidos.
    - expect: Se crea el jugador.
    - expect: Aparece en Jugadores y en la nómina correspondiente.
    - expect: La respuesta HTTP es 201.
  2. Intentar crear jugadores con nombre vacío, selección inexistente, posición inválida, edad 14, edad 46, edad decimal o equipo vacío.
    - expect: La API responde 400.
    - expect: La interfaz muestra un mensaje claro en español.
    - expect: No se persiste ningún registro inválido.
  3. Probar los límites 15 y 45.
    - expect: Ambas edades son aceptadas si el resto del jugador es válido.

#### 3.2. CP-010. Rechazar jugador duplicado por seleccion

**File:** `tests/jugadores/duplicado.spec.ts`

**Steps:**
  1. Crear un jugador con un nombre conocido dentro de una selección.
    - expect: El primer registro se crea correctamente.
  2. Crear el mismo nombre variando mayúsculas, tildes o espacios repetidos en la misma selección.
    - expect: La API responde 409.
    - expect: La interfaz muestra el conflicto.
    - expect: No se crea un segundo registro.
  3. Usar el mismo nombre en una selección distinta.
    - expect: El nombre puede existir en la segunda selección si no es duplicado dentro de ella.

#### 3.3. CP-011. Editar solo edad equipo y posicion

**File:** `tests/jugadores/editar.spec.ts`

**Steps:**
  1. Editar un jugador cambiando edad, equipo y posición.
    - expect: La interfaz y la API persisten los tres cambios.
    - expect: El nombre y la selección permanecen iguales.
  2. Enviar por API nombre o selección junto con la actualización.
    - expect: La API responde 400.
    - expect: No cambia el nombre ni la selección del jugador.

#### 3.4. CP-012. Confirmar eliminacion individual

**File:** `tests/jugadores/eliminar.spec.ts`

**Steps:**
  1. Cancelar la eliminación de un jugador.
    - expect: El jugador permanece en todas las vistas.
  2. Confirmar la eliminación.
    - expect: El jugador desaparece del listado y de la nómina.
    - expect: La API responde 200.
    - expect: No afecta a otros jugadores ni a la selección.

### 4. Nóminas QA - API, Accesibilidad y Evidencia

**Seed:** `tests/seed.spec.ts`

#### 4.1. CP-013. Validar contrato HTTP de selecciones jugadores y estadisticas

**File:** `tests/api/contrato-http.spec.ts`

**Steps:**
  1. Ejecutar consultas GET de selecciones, jugadores y estadísticas.
    - expect: Las respuestas son 200.
    - expect: Los JSON tienen la forma documentada.
    - expect: Los errores usan {"error":"mensaje en español"}.
  2. Ejecutar POST, PUT y DELETE válidos e inválidos.
    - expect: Las operaciones válidas usan 200 o 201 según corresponda.
    - expect: Datos inválidos responden 400.
    - expect: Recursos inexistentes responden 404.
    - expect: Duplicados responden 409.
  3. Validar paginación con pagina y limite.
    - expect: pagina y limite válidos devuelven datos, total, pagina y limite.
    - expect: pagina menor que 1 o limite fuera de 1 a 100 responden 400.

#### 4.2. CP-014. Verificar navegación por teclado y semantica

**File:** `tests/accesibilidad/navegacion-teclado.spec.ts`

**Steps:**
  1. Recorrer las pestañas, formularios, botones y paginación usando teclado.
    - expect: Todos los controles tienen foco visible.
    - expect: El orden de foco es lógico.
    - expect: Las pestañas muestran estados seleccionados correctamente.
    - expect: Las tablas mantienen encabezados asociados.
  2. Navegar los estados de éxito y error.
    - expect: Los mensajes son identificables.
    - expect: Los errores tienen nombre o rol adecuado.
    - expect: El foco no queda atrapado ni en elementos ocultos.
  3. Revisar pantallas estrechas.
    - expect: La tabla conserva etiquetas visibles.
    - expect: Las acciones no quedan fuera del borde.
    - expect: El scroll no oculta controles principales.

#### 4.3. CP-015. Preparar evidencia reproducible

**File:** `tests/evidencia/fallo-reproducible.spec.ts`

**Steps:**
  1. Ejecutar el conjunto completo desde una base temporal limpia.
    - expect: Cada prueba registra resultado, navegador y estado inicial.
    - expect: Los fallos generan traza o captura útil.
    - expect: No se modifican data/nominas.db.json ni Nominas.xlsx.
  2. Cerrar con resultados aprobados, reprobados, bloqueados u omitidos.
    - expect: Existe lista de defectos con pasos mínimos.
    - expect: Las omisiones tienen justificación.
    - expect: La conclusión identifica decisiones humanas pendientes.
