# Zetta's Symphonies

Juego de ritmo para el navegador con Zetta, de SoulFighter: un ensayo guiado y tres canciones («We Are One Tonight», «Rehearsal Is Over» y «Still in Bloom») en fácil, normal, difícil y experto (este con cinco carriles).

- `juego/`: la página que publica Netlify. Cada cambio en `main` se publica solo.
- `juego/config.js`: dirección y clave pública de Supabase, las mismas de Buscaminas marino. Nunca pongas aquí la clave secreta.
- `juego/reglas.js`: canciones, dificultades, márgenes de acierto y puntos. Para esconder una canción, agrégale `oculta: true`.
- `juego/partituras.js`: las notas de cada canción. Lo genera `herramientas/partituras.py`; ninguna canción puede pasar de 90 segundos.
- `base-de-datos.sql`: tabla del ranking. Se ejecuta a mano una vez en Supabase, en SQL Editor.
- `niveles.sql`: actualiza una tabla ya creada cuando se agregan niveles.
