# Portfolio de Lorenzo Villarroel Pérez

Sitio estático en español. GitHub Pages publica `main` desde la raíz de este
repositorio en <https://lorenzovillarroel90.github.io/portfolio/>. Es un sitio
independiente del repositorio que ocupa la raíz del dominio.

## Publicar un artículo

1. Crea `_posts/AAAA-MM-DD-titulo-corto.md` con la fecha de publicación.
2. Usa este encabezado y escribe el artículo en Markdown:

   ```markdown
   ---
   layout: post
   title: "Título del artículo"
   description: "Resumen de una frase."
   ---

   Texto del artículo.
   ```

3. Revisa el contenido y haz push a `main`. Jekyll genera la página y añade
   el artículo al índice y a la portada. No uses `main` para borradores
   confidenciales: el repositorio es público.

Los proyectos se editan en `_data/projects.yml`. Los iconos son los de las apps
del autor en la App Store. No hay analítica, formularios ni scripts de terceros.
