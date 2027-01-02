---
name: recuperar-modulo
description: Localiza una funcionalidad de Lady Run original, de Pata y Pico (LadyHungry) o de otro proyecto, analiza de qué depende (módulos, paquetes, assets, configuración, reglas, datos) y propone cómo adaptarla a Lady Run 2.0 (TypeScript estricto, React, Phaser) conservando sus reglas originales. Solo investiga y propone; no implementa hasta que el usuario lo autorice. Úsala cuando el usuario diga "recupera", "trae", "cómo lo hacía el original" o quiera reutilizar algo de otro proyecto.
argument-hint: "<funcionalidad a recuperar> [proyecto de origen]"
---

# Recuperar un módulo de otro proyecto

Argumentos recibidos: $ARGUMENTS

**Esta skill no escribe código en Lady Run 2.0.** Produce un informe y una propuesta, y espera la orden explícita del usuario ("impleméntalo", "hazlo"). Aprobar la idea no es luz verde. Los proyectos de origen son solo lectura: no se modifican ni se integra nada en ellos.

## Dónde buscar

- Lady Run original: `../lady-run-app` (en producción con jugadores; `src/screens/modalRunner/RunnerScreen.jsx` tiene un cambio del usuario sin commitear que no se toca). Reglas y constantes: `src/game/config/`, `docs/`.
- Pata y Pico: `../Lady-Hungry/LadyHungry` (`docs/LadyRun.md`, `Documentacion.txt`; el tapeo está en `src/screens/modalCombat/CombatScreen.jsx`).
- Otro proyecto: el que indique el usuario.
- Antes de proponer nada, busca también en Lady Run 2.0 (`Grep`): puede existir ya algo parecido y entonces se reutiliza.

## Pasos

1. **Localizar.** Con `Grep` y `Glob` encuentra el archivo o archivos donde vive la funcionalidad (nombres de función, textos de interfaz, constantes). Si hay varias candidatas, dilo y pregunta cuál en texto plano.
2. **Trazar dependencias** desde el archivo de entrada:
   ```
   node tools/recuperar/dependencias.mjs <archivo-de-entrada> [--raiz=<proyecto>]
   ```
   Da módulos propios (marca los de config o reglas), paquetes npm con versión, assets con tamaño, variables de entorno, tablas de Supabase y rutas no resueltas. Es solo lectura. Si el archivo de entrada arrastra media aplicación (p. ej. `RunnerScreen.jsx`, 21 módulos y 157 assets), traza desde el archivo más pequeño que contenga la funcionalidad.
3. **Leer de verdad** los archivos clave. El script no entiende el código, solo lo recorre: las reglas hay que leerlas.
4. **Extraer las reglas originales** (valores, fórmulas, condiciones, orden de eventos) tal cual, con archivo y línea, para conservarlas. Si el original tiene un comportamiento raro pero intencionado, se respeta y se anota.
5. **Separar** en el informe:
   - *Reutilizable casi igual*: lógica pura, constantes, datos de catálogo.
   - *Requiere adaptación*: lo ligado a React/DOM/CSS del original que en 2.0 pasa a Phaser, el estado que hoy vive en un componente, el JavaScript que debe pasar a TypeScript estricto (sin `any`, sin `as`, sin `!`), los eventos que deben ir por `testEvents.ts` tipados.
   - *No se trae*: lo que depende de cosas que 2.0 no tiene (Supabase, tienda, usuarios) hasta que se decida.
6. **Proponer la adaptación** a la estructura de 2.0: en qué archivos iría (`src/game/run/`, `src/game/obstacles/`, `src/lab/`...), qué constantes van a `src/game/run/config.ts`, qué assets hay que copiar (y pasar por `hoja-de-sprites`, `extraer-assets` o `preparar-escenario` si hace falta) y en qué orden se haría.
7. **Preguntar** en texto plano lo que sea decisión del usuario y terminar con el informe. No propongas tareas extra al cierre.

## Formato del informe

Breve y con rutas exactas: qué es, dónde está, de qué depende (resumen del script), reglas originales a conservar, qué se reutiliza, qué se adapta, qué se deja fuera, propuesta de pasos y dudas.

## Límites

- No afirmar que algo "funciona igual" sin haberlo comprobado: di qué archivos leíste y qué no.
- `dependencias.mjs` lee el código como texto: no resuelve alias de Vite, imports con ruta calculada ni assets con nombre armado en tiempo de ejecución. Pueden faltar dependencias; búscalas a mano en el código que leas.
- Los assets del original van por `runnerPreloadAssets.js`: si la funcionalidad usa imágenes o sonidos, compruébalo ahí.
