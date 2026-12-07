# Portfolio personal

- Publica la web desde `main` mediante GitHub Pages. Usa enlaces compatibles con
  el subdirectorio `/portfolio/`; no modifiques el sitio de la raíz del dominio.
- Conserva el inglés como idioma inicial y el español en `/es/`. Verifica el
  selector y la navegación en móvil y escritorio. No atribuyas cargos, fechas o artículos al propietario sin respaldo.
- Mantén la arquitectura estática y no añadas seguimiento ni servicios externos
  sin autorización. Consulta el README para publicar artículos.

## Criterios editoriales

- Sigue el método científico en los artículos técnicos: plantea la pregunta y
  una hipótesis comprobable, describe el diseño y cómo se verificó, muestra los
  resultados y cierra con su interpretación y límites. No presentes una
  hipótesis formulada a posteriori como prerregistrada ni una prueba propuesta
  como ejecutada.
- Haz comparaciones equivalentes. Distingue prevención, detección y corrección;
  no uses un ejercicio con el fallo ya señalado para estimar el coste de
  descubrirlo. Para agentes, fija modelo, configuración y entradas; usa
  controles válidos, repeticiones y verificación independiente. Reporta
  aciertos, falsos positivos, resultados negativos o inconclusos y qué no se midió.
- Usa datos medidos y trazables. Conserva el desglose por ejecución, versiones,
  revisiones de código y definición de la métrica. No confundas tokens de
  entrada, caché y salida con factura; no generalices a partir de un solo caso.
- Integra el código real junto a la explicación, no en un apéndice. Identifica
  ejemplos adaptados y fallos sembrados. Al mostrar mocks, incluye el protocolo
  original, la declaración y cierre de la clase generada y el test que usa el
  mock; marca métodos omitidos con un comentario. Los ejemplos de tests Swift
  deben usar Swift Testing, Given/When/Then y `createSUTAndDependencies` en
  Given cuando haya SUT; si el helper es local, va tras `Dependencies` y antes
  del primer test. Verifica los ejemplos con las herramientas del proyecto.
- Usa bloques con identificador de lenguaje y resaltado visible. Incluye
  gráficos o diagramas cuando expliquen mejor el dato, con etiquetas, unidades
  y alternativa en texto. Enlaza las fichas del App Store cuando cites apps.
- Revisa enlaces, navegación entre idiomas, legibilidad del código y gráficos
  y ausencia de desbordamiento en móvil y escritorio bajo `/portfolio/`.
  No publiques borradores ni código privado sin autorización.
- Cuando un ejemplo use una plataforma concreta, explica qué principio se
  puede trasladar a otras tecnologías y qué resultados se limitan al caso.
