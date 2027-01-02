---
name: resumen-tecnico
description: Redacta un resumen solo técnico de lo logrado en los commits recientes de Lady Run 2.0 (por defecto los de hoy), para pegarlo en otra conversación, por ejemplo con GPT. Úsala cuando el usuario pida texto de lo hecho, un resumen de los commits o "solo lo técnico".
argument-hint: "[periodo, por ejemplo ayer o últimos 3 commits]"
---

# Resumen técnico

Texto para pegar en otra conversación, de modo que quien lo lea entienda qué se ha construido. Solo lo técnico: nada del
proceso de la conversación, de las dudas ni de las correcciones.

Argumentos recibidos: $ARGUMENTS

## Pasos

1. Lee los commits. Por defecto los de hoy: `git log --since=midnight --format="%h %s%n%b" --stat`. Si hay argumento, ajusta el rango (`--since="yesterday"`, `-n 3`...).
2. Si hay cambios sin commitear (`git status --short`), menciónalos aparte y di que no están subidos.
3. Para entender mecanismos y cifras, lee el código o la documentación relacionada en vez de quedarte con el mensaje del commit (véase `docs/`).
4. Escribe el texto **en el chat**, no en un archivo, con este formato:
   - Agrupado por capacidad, no por commit.
   - De cada una: qué hace, cómo funciona en una o dos frases, los valores y constantes relevantes y el archivo donde vive.
   - Sin emojis ni guion largo, y sin adornos.
5. Cierra ahí, sin proponer tareas.
