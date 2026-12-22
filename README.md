# Zetta's Symphonies

Juego de ritmo para el navegador con Zetta, de SoulFighter: un ensayo guiado y tres niveles (parque, azotea y concierto).

- `juego/`: la página que publica Netlify. Cada cambio en `main` se publica solo.
- `juego/config.js`: dirección y clave pública de Supabase, las mismas de Buscaminas marino. Nunca pongas aquí la clave secreta.
- `juego/reglas.js`: niveles, márgenes de acierto y puntos.
- `juego/partituras.js`: las notas de cada canción.
- `base-de-datos.sql`: tabla del ranking. Se ejecuta a mano una vez en Supabase, en SQL Editor.
