# Zetta's Symphonies

Juego de ritmo para el navegador con Zetta, de SoulFighter: un ensayo guiado y cuatro canciones («We Are One Tonight», «Rehearsal Is Over», «Still in Bloom» y «Rondo Riot») en fácil, normal, difícil, experto y maestro (los dos últimos con cinco carriles).

«Rondo Riot» usa la melodía de «Rondo alla Turca» de Mozart, de dominio público.

- `juego/`: la página que publica Netlify. Cada cambio en `main` se publica solo.
- `juego/config.js`: dirección y clave pública de Supabase, las mismas de Buscaminas marino. Nunca pongas aquí la clave secreta.
- `juego/reglas.js`: canciones, dificultades, márgenes de acierto y puntos. Para esconder una canción, agrégale `oculta: true`.
- `juego/partituras.js`: las notas de cada canción. Lo genera `herramientas/partituras.py`; ninguna canción puede pasar de 90 segundos, salvo las de la lista LARGAS.
- `base-de-datos.sql`: tabla del ranking. Se ejecuta a mano una vez en Supabase, en SQL Editor.
- `niveles.sql`: actualiza una tabla ya creada cuando se agregan niveles.

## Luces de los escenarios

`juego/luces.js` dibuja los cuatro escenarios con WebGL2: focos, sombras, reflejos, niebla, láseres y resplandor, y reacciona a la música. La tabla `ESC` dice qué imagen, mapa de relieve (`img/lz_*.webp`) y luces usa cada uno. En Ajustes se elige la calidad; la automática empieza en Ultra y baja sola si el equipo va lento. Si el equipo no puede, se juega con el escenario normal.

## Estrellas, medallas y premios

`juego/premios.js` tiene las listas `PREMIOS` (cuántas estrellas pide cada uno) y `MEDALLAS` (qué hay que hacer). Cada nivel da hasta 3 estrellas: pasarlo, rango A o mejor y combo completo. Todo se guarda en el dispositivo de cada jugador. El botón «Prueba: abrir todos los premios» solo aparece en la versión de prueba de claude.ai.

## Zetta en 3D

`juego/zetta3d.js` mueve y dibuja el modelo; `juego/z3/` trae el modelo ligero, los bailes, la textura y las caras. `PASOS` dice qué baile usa cada canción y `VOZ` cuándo abre la boca. Una canción sin `PASOS` usa la Zetta dibujada, igual que si el equipo no puede con el 3D. Los archivos de `z3/` se generan con `herramientas-3d/exporta.py` a partir de los FBX de Meshy.
