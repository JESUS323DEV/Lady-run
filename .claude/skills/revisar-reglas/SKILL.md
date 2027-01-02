---
name: revisar-reglas
description: Revisa el código modificado de Lady Run 2.0 contra las reglas del proyecto (TypeScript estricto, sin guiones largos, sin emojis, sin CSS en línea, etc.). Úsala antes de dar un trabajo por terminado, antes de publicar o cuando el usuario pida revisar las reglas.
---

# Revisar reglas

Las reglas están en `CLAUDE.md` y no se repiten aquí. El script `revisar.mjs` comprueba las que se pueden detectar sin interpretar, solo sobre las líneas
añadidas respecto a HEAD y sobre los archivos nuevos.

## Pasos

1. `node .claude/skills/revisar-reglas/revisar.mjs` desde la raíz del repo. Detecta: `any`, aserciones `as`, `!` de no nulo, `@ts-ignore`, estilos en línea, `%` y `flex: 1` en CSS, emojis y el guion largo.
2. `npx tsc --noEmit`: detecta además las variables y parámetros sin usar.
3. Revisa cada hallazgo. Pueden ser falsos positivos, por ejemplo una línea de un `import` de varias líneas con `as`. Corrige los reales que sean del trabajo actual.
4. Lo que el script no puede ver se revisa leyendo el diff: no haber tocado lo que no se pidió, no haber duplicado algo que ya existía en el código, en `tools/` o en `docs/`, y que los assets nuevos queden cubiertos por la carga del juego.
5. Informa de lo encontrado y de lo corregido. Si no hay nada, dilo en una línea.

## Relacionadas

`publicar` aplica este procedimiento antes del commit.
