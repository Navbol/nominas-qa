# Informe de calidad de nóminas

## Resumen

- Filas de datos antes de limpiar (sin contar el encabezado principal): 3008.
- Filas en los archivos limpios: 2939.
- Filas enviadas a cuarentena (incluye encabezados repetidos y filas conservadas para revisión): 93.

## Defectos encontrados

- Encabezados repetidos retirados: 69; encabezados con "Posiciónónn": 2.
- Valores de Selección, Jugador o Equipo corregidos por espacios/tabulaciones: 743 (Selección: 336; Jugador: 228; Posición: 0; Edad: 0; Equipo: 179).
- Nombres de selección corregidos con el diccionario: 210 (Paises Bajos → Países Bajos: 42; Hungria → Hungría: 42; CostaRica → Costa Rica: 42; Canada → Canadá: 42; Turquia → Turquía: 42).
- Grupos de clubes unificados automáticamente por espacios, mayúsculas o tildes: 20; celdas cambiadas: 46.
- Cambios de clubes aprobados desde el mapeo: 0.
- Variantes de clubes pendientes de revisión humana: 47.
- Filas idénticas duplicadas retiradas: 0.
- Grupos de selección y jugador con datos distintos: 12; filas preservadas para revisión: 24.
- Jugadores sin nombre enviados a cuarentena: 0.
- Edades vacías o no numéricas: 0; filas con edad incompleta: 0.
- Filas sin equipo: 0.
- Posiciones fuera de la lista permitida y enviadas a cuarentena: 0.
- Edades fuera del rango de error (15 a 45): 0.
- Edades fuera del rango de advertencia (17 a 42), pero dentro del rango permitido: 1.

## Selecciones con una cantidad distinta de 42 jugadores

### Menos de 42

- Uruguay: 41

### Más de 42

Ninguna.

## Clubes pendientes de revisión

Hay 47 propuestas. No se aplican hasta aprobarlas en data/mapeo_clubes.json.

- Al Ain → Al-Ain (1)
- Al Arabi(Qat) → Al-Arabi(Qat) (1)
- Al Jazira → Al-Jazira (2)
- Al Wasl → Al-Wasl (3)
- Al-Ahli (KSA) → Al-Ahli(KSA) (1)
- Al-Arabi (Qat) → Al-Arabi(Qat) (2)
- Al-Arabi SC(Qat) → Al-Arabi (Qat) (1)
- Al-Fayha (KSA) → Al Fayha(KSA) (1)
- Al-Gharafa(Qat) → Al Gharafa(Qat) (2)
- Al-Hilal(KSA) → Al Hilal (KSA) (1)
- Al-Shabab (KSA) → Al-Shabab(KSA) (1)
- Al-Wakrah SC(Qat) → Al-Wakrah SC (Qat) (1)
- Al-Wakrah(Qat) → Al Wakrah(Qat) (1)
- America Mex → América-Mex (1)
- Atletic Bilbao → Athletic Bilbao (1)
- Atletico Madrid → Athletico Madrid (1)
- Bayer Leverkiusen → Bayer Leverkusen (3)
- Charleroi S. C. → Charleroi S. C (2)
- DC United → D.C. United (1)
- Dinamo Zagreb → Dinamo Zagred (2)
- Eintracht Fráncfort → Eintracht Frankfurt (4)
- Eintracht Frankfurt → Eintracht Fráncfort (6)
- Fullham → FullHam (1)
- FullHam → Fullham (2)
- Girona FC → Girona F.C (1)
- Hertha Berlin → Herta Berlin (1)
- Inter de Miami → Inter Miami CF (2)
- Inter Miami CF → Inter de Miami (3)
- Internacional-Br → Internacional Br (1)
- Internacional(Br) → Internacional Br (1)
- Leads United → Leeds United (2)
- Liverpool(Urug) → Liverpool-Urug (1)
- Machester City → Manchester City (2)
- Manchesterr City → Manchester City (1)
- Newcastle United. → Newcastle United (2)
- Paksi SE → Paksi FC (1)
- PAOK Salonika → PAOK Salónica (4)
- Pyramids F. C → Pyramids FC (1)
- RCD Espanyolol → RCD Espanyol (1)
- Rubin Kazan → Rubín Kazán (1)
- Rubin Kazán → Rubín Kazán (3)
- Shabab Al-Ahli(UAE) → Shabab Al-Ahli (UAE) (1)
- Shamrock Rovers F → Shamrock Rovers (1)
- Sporing Braga → Sporting Braga (1)
- Stade Rennes → Stade Rennais (1)
- Vasco Da Gamma → Vasco da Gama (1)
- Viking FC → Viking FK (1)

## Advertencias e inconsistencias con las expectativas

- Džafić (Bosnia y Herzegovina): 16 años, fila 2825
- El archivo no contiene las aproximadamente 26 filas incompletas de Honduras mencionadas como expectativa; todas las filas de Honduras tienen edad y equipo en la fuente recibida.
- No se encontraron jugadores sin nombre en la fuente recibida.
- Las filas con datos distintos para la misma selección y jugador se mantienen en el archivo limpio y también se señalan en cuarentena.
