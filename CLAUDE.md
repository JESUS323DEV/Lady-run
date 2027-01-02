# Lady Run 2.0

Laboratorio y biblioteca de animaciones del juego. Phaser 4, React y TypeScript. Proyecto independiente
del original (`../lady-run-app`), que está en producción con jugadores.

## Límites del proyecto

- No modificar el original ni integrar el motor 2.0 en él hasta que el usuario lo pida. Se puede leer como referencia.
- No añadir dependencias sin permiso. Los scripts se hacen con `node`.
- Lady Run se juega solo en horizontal (lienzo de 860x440, 2:1), también en móvil. No hay versión vertical ni se planea: no diseñar escenarios, interfaz ni editor pensando en vertical. En el móvil el lienzo ocupa toda la pantalla (con el teléfono girado) y los controles van en una franja fina arriba. Para Historia, el único escenario activo es la ciudad nueva (`ciudad-capas`); los demás quedan aparcados como legacy.

## Forma de trabajar

- Implementar solo tras una orden explícita. Aprobar una idea no es luz verde para escribir código.
- Antes de crear algo, buscar en el código, en `tools/` y en `docs/` si ya existe algo parecido.
- Alcance estricto: hacer lo pedido y nada más. Al cerrar, no proponer tareas nuevas.
- No afirmar sin comprobar. Decir qué se comprobó y qué no, sin presentar una parte como si fuera el conjunto.
- Si el usuario interrumpe, parar y esperar.
- Las preguntas se hacen en texto plano, nunca con AskUserQuestion.
- La comprobación visual la hace el usuario: nada de navegadores ni capturas. Sí se pueden componer vistas previas de PNG con scripts de Node en el scratchpad y leerlas con Read.
- Efectos visuales a ciegas: explicar el plan en 2 o 3 líneas y esperar el ok. Tras 2 intentos fallidos, parar y avisar, sin prometer "esta vez sí".
- Evitar comandos de shell muy anidados.

## Código

- TypeScript estricto: prohibido `any`, `as`, `@ts-ignore` y `!` (aserción de no nulo). Sin variables ni parámetros sin usar. `npm run build` (comprobación de tipos y Vite) debe pasar.
- Sin CSS en línea, sin `%` en CSS, sin `flex: 1`. Nunca un selector CSS por etiqueta bajo `#root`: darle una clase propia.
- Sin emojis. Sin guion largo (el carácter Unicode U+2014) en ningún texto ni comentario: usar punto, coma o reescribir.
- Comentarios y textos en español.
- Todo asset nuevo debe quedar cubierto por la carga del juego.

## Git

- Nada de commit ni push sin orden explícita ("commit y push").
- Rama local `dev`. Se sube a la rama remota `lady-run-2` con `git push origin dev:lady-run-2`. No tocar otras ramas.
- Commits en español y sin línea Co-Authored-By. Esta regla prevalece sobre la atribución por defecto de las herramientas.

## Dónde está cada cosa

- Reglas de juego decididas: `docs/reglas-modo-historia.md`. Notas y pendientes: `docs/notas-pendientes.md`. Análisis de fondos: `docs/fondos/`.
- Herramientas de fondos y sprites: `tools/fondos/` (ver su `README.md`).
- Procedimientos repetibles, en `.claude/skills/`: `preparar-escenario`, `montar-capa-escenario`, `luces-de-noche`, `hoja-de-sprites`, `comparar-imagenes`, `extraer-assets`, `inventario-assets`, `recuperar-modulo`, `revisar-reglas`, `resumen-tecnico` y `publicar` (solo manual).
- El `README.md` de la raíz está desfasado (habla de JavaScript y de una estructura anterior): no fiarse de él.
