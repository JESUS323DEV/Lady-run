---
name: publicar
description: Comprueba, hace commit y sube a GitHub el trabajo de Lady Run 2.0. Solo se ejecuta cuando el usuario escribe /publicar.
disable-model-invocation: true
argument-hint: "[primera línea del mensaje de commit]"
---

# Publicar

Las reglas de git (cuándo, rama de subida, mensaje sin Co-Authored-By) están en `CLAUDE.md` y se siguen tal cual.
Esta skill solo ordena los pasos. Invocarla con `/publicar` cuenta como la orden explícita de hacer commit y push.

Argumentos recibidos: $ARGUMENTS

## Pasos

1. `git status --short` y `git diff --stat`: confirma qué entra. No incluyas nada que parezca un secreto (`.env`, claves). `dist` y `node_modules` ya están ignorados.
2. `npm run build`. Si falla, para y enseña el error: no se hace commit con el build roto.
3. Aplica el procedimiento de la skill `revisar-reglas` sobre los cambios. Si hay hallazgos reales, enséñalos y para antes del commit. Si son falsos positivos, dilo y sigue.
4. `git add -A` y commit. Si hay argumento, úsalo como primera línea. Si no, escribe una primera línea que diga qué cambia, en el estilo de `git log -5 --format=%s`. Añade un cuerpo con viñetas solo si el cambio es grande.
5. Sube como indica `CLAUDE.md`.
6. Informa en pocas líneas: hash del commit, archivos incluidos y resultado del push. Los avisos de saltos de línea (LF por CRLF) de Windows son normales: no los menciones.
