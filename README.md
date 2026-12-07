# Portfolio de Lorenzo Villarroel Pérez

GitHub Pages publica `main` desde la raíz de este repositorio. La
[portada en inglés](https://lorenzovillarroel90.github.io/portfolio/) es la
predeterminada. La [portada en español](https://lorenzovillarroel90.github.io/portfolio/es/)
tiene su propia URL. Es un sitio independiente del que ocupa la raíz del dominio.

## Publicar un artículo

Crea `_posts/AAAA-MM-DD-titulo-corto.md` con la fecha de publicación y este encabezado:

```markdown
---
layout: post
lang: en
title: "Article title"
description: "One-sentence summary."
permalink: /articles/short-title/
---

Article text in Markdown.
```

Para español, usa `lang: es` y un enlace permanente `/es/articulos/titulo-corto/`.
Si existe una traducción, usa archivos distintos y añade el mismo
`translation_key: stable-topic-id` en los dos encabezados. El selector saltará
a la traducción si existe o al índice del otro idioma si no se ha publicado.

Al hacer push a `main`, Jekyll incorpora los artículos a la portada y al índice
de su idioma. No uses el repositorio público para borradores confidenciales.

Los textos comunes se editan en `_data/languages.yml` y los proyectos en
`_data/projects.yml`. No hay analítica, formularios ni scripts de terceros.
