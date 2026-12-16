# Variantes de foto de perfil

Fecha: 2026-12-16

## Foto activa

La foto de perfil publicada en https://waldopanozo.github.io es **arcade #5, cyberpunk terminal + Tux**:

- `assets/img/profile-arcade-neon.webp` (600x600, la que usan los navegadores con soporte WebP)
- `assets/img/profile-arcade-neon.png` (600x600, respaldo dentro de `<picture>`)

Se usa en la portada (`index.html`, bloque `hero-photo`). La foto de la sección "About" (`assets/img/profile_2.jpg`) no cambió.
Las imágenes para compartir en redes (`og:image` / `twitter:image`) siguen usando `assets/img/og-cover.png`, que no es la foto de perfil.

La foto anterior era `assets/img/profile_small_blue.webp` (con respaldo `profile_small_blue.png`). Esos archivos siguen en `assets/img/` sin uso, y hay copia en esta carpeta.

## Cómo se hicieron

Todas las variantes fueron generadas con IA a partir de fotos propias de Waldo. Las fotos de referencia originales no se guardan en este repositorio porque son privadas.

Hay dos estilos:

- **Arcade pixel-art neon**: ilustración estilo pixel art con colores neón, inspirada en videojuegos arcade.
- **Realistic neon**: retrato más realista con iluminación neón.

## Archivos

| Archivo | Estilo | Descripción |
|---|---|---|
| `arcade-variant-1-fighter-select.webp` | Arcade pixel-art neon | Pantalla de selección de personaje de juego de lucha, retrato dentro de un círculo neón. |
| `arcade-variant-2-sidescroller-laptop-tux.webp` | Arcade pixel-art neon | Escena de juego de plataformas, con laptop y Tux. |
| `arcade-variant-3-crt-arcade-cabinet.webp` | Arcade pixel-art neon | Máquina arcade con pantalla CRT y Tux. |
| `arcade-variant-4-neon-maze-invaders.webp` | Arcade pixel-art neon | Laberinto neón estilo arcade con invasores pixelados. |
| `arcade-variant-5-cyberpunk-terminal-tux.webp` | Arcade pixel-art neon | **Activa.** Terminal cyberpunk con ciudad neón de fondo y Tux. |
| `arcade-variant-5-cyberpunk-terminal-tux.png` | Arcade pixel-art neon | La variante activa en PNG original (1024x1024). |
| `arcade-contact-sheet-arcade.webp` | Arcade pixel-art neon | Hoja de contacto con las 5 variantes arcade. |
| `arcade-preview-circle-arcade.webp` | Arcade pixel-art neon | Vista previa de las 5 variantes arcade recortadas en círculo. |
| `realistic-variant-1-cyberpunk.webp` | Realistic neon | Retrato realista con fondo cyberpunk de circuitos. |
| `realistic-variant-2-tux.webp` | Realistic neon | Retrato realista dentro de un círculo con Tux. |
| `realistic-variant-3-monitors.webp` | Realistic neon | Retrato realista frente a monitores con código. |
| `realistic-variant-4-synthwave.webp` | Realistic neon | Retrato realista estilo synthwave con sol retro. |
| `realistic-variant-5-professional.webp` | Realistic neon | Retrato realista más sobrio, con símbolos de código. |
| `realistic-contact-sheet-5-variants.webp` | Realistic neon | Hoja de contacto con las 5 variantes realistas. |
| `realistic-preview-circle.webp` | Realistic neon | Vista previa de las 5 variantes realistas recortadas en círculo. |
| `draft-raw-v1.jpg` → `draft-raw-v1.webp` | Realistic neon | Borrador previo, parecido a la variante realista 1. |
| `draft-raw-v1b.webp` | Realistic neon | Borrador previo, segunda versión de la variante realista 1. |
| `draft-raw-v2.webp` | Realistic neon | Borrador previo, parecido a la variante realista 2. |
| `draft-raw-v3.webp` | Realistic neon | Borrador previo, parecido a la variante realista 3. |
| `draft-raw-v4.webp` | Realistic neon | Borrador previo, parecido a la variante realista 4. |
| `draft-raw-v5.webp` | Realistic neon | Borrador previo, parecido a la variante realista 5. |
| `draft-raw-variant-1.webp` | Realistic neon | Borrador previo con fondo de circuitos. |
| `draft-raw-variant-2.webp` | Realistic neon | Borrador previo con fondo de circuitos y Tux. |
| `draft-zoom-v1.webp` | Realistic neon | Recorte ampliado del fondo de un borrador. |
| `draft-zoom-v3.webp` | Realistic neon | Recorte ampliado del fondo de un borrador. |
| `previous-profile_small_blue.webp` | Ilustración anterior | Foto de perfil anterior (camiseta azul con el logo de Tux, fondo azul). |
| `previous-profile_small_blue.png` | Ilustración anterior | Respaldo PNG de la foto de perfil anterior. |

Los archivos archivados están en WebP (calidad ~82) conservando su tamaño original (1024x1024 las variantes).

## Cómo cambiar la foto activa

1. Elegir una variante de esta carpeta y generar versiones de 600x600:
   ```bash
   python3 -c "from PIL import Image; im=Image.open('assets/img/profile-variants/<variante>.webp').convert('RGB').resize((600,600), Image.LANCZOS); im.save('assets/img/<nuevo-nombre>.webp','WEBP',quality=85); im.save('assets/img/<nuevo-nombre>.png',optimize=True)"
   ```
   Usar un nombre de archivo nuevo (por ejemplo `profile-<variante>.webp`) para evitar problemas de caché.
2. En `index.html`, dentro de `hero-photo`, cambiar las dos referencias:
   - `<source srcset="assets/img/profile-arcade-neon.webp..." type="image/webp">`
   - `<img src="assets/img/profile-arcade-neon.png..." ...>`
3. Si se reutiliza el mismo nombre de archivo, subir el parámetro de versión (`?v=...`) en esas referencias.
4. Actualizar la sección "Foto activa" y la tabla de este README.
