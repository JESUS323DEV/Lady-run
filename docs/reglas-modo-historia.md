# Reglas del Modo Historia (borrador)

Estado: reglas decididas en conversación el 2027-01-01. Es un borrador vivo: solo lleva lo que se ha decidido, y lo que aparece en "Abierto" queda sin resolver a propósito.

## Alcance

- Se diseña primero el Modo Historia. Las reglas que encajen pasarán después al Modo Libre, que seguirá con escenarios al azar como el original.
- El único escenario activo es la **ciudad nueva** (`ciudad-capas`). Los demás quedan aparcados como legacy y se irán mejorando más adelante.
- El lore y las historias quedan para después. Ahora solo se planifican reglas.

## Estructura de un escenario

Cada escenario tiene dos fases seguidas:

1. **Duelo.** Carrera contra un rival con tarjetas de personaje.
2. **Jefe.** Desaparecen las tarjetas, el jefe aparece en el lado contrario a Lady y se pelea con proyectiles.

Si Lady pierde en cualquiera de las dos fases, se repite el escenario entero (duelo y jefe).

Los escenarios se pueden rejugar. La idea es que sean farmeables.

## Duelo

Igual que el original (comprobado leyendo `RunnerScreen.jsx`):

- Cada uno corre en su propia pista, con las mismas físicas de salto.
- 3 vidas para cada uno. Tras un golpe hay 0,9 s de invulnerabilidad.
- 3 cargas de sabotaje, con recarga de 10 s.
- Un botón lanza un obstáculo a la pista del rival. No es un proyectil: cae en su carril y el rival tiene que esquivarlo.
- El rival (CPU) esquiva simulando su propia trayectoria. Lo que varía con la dificultad es cuánto tarda en reaccionar, cuánto falla el momento del salto y cuánto ve de lejos.
- La CPU te sabotea al azar: un 2% por segundo al principio y un 15% por segundo desde el tramo 3.
- Pierde quien choque 3 veces. Cuando el rival se queda sin vidas se pasa a la fase jefe.

## Jefe

- Números del original para todos los jefes por ahora. Se irán ajustando probando.
- **Vida del jefe:** 40.
- **Tus disparos:** 4 cargas, recarga de 5 s y 1 s de espera entre disparos. Cada impacto hace 5 de daño, así que hacen falta 8 impactos. Velocidad del proyectil: 350 px/s.
- **Altura de impacto:** el disparo solo cuenta si tiene la altura adecuada. El jefe puede elevarse 70 px para esquivar (en Fácil, a partir de la mitad de vida).
- **Ataque del jefe:** tiene su propia cadencia, distinta de la del duelo: 3 cargas, recarga de 3 s y un 40% de probabilidad por segundo de atacar.
- **Aviso del ataque:** antes de disparar hace un gesto de carga de 350 ms. Si dispara seguido, cada disparo carga 250 ms más que el anterior. La racha se corta tras 2 s sin atacar.
- El botón pasa de lanzar obstáculos a lanzar proyectiles (huesos).
- Los obstáculos siguen saliendo durante la pelea, en oleadas cada 5 s (en el original, solo en Fácil).

## Recompensas al ganar un escenario

- Monedas.
- Huesín.
- El compañero del jefe, **por probabilidad** (no es seguro).
- Armaduras nuevas, que se irán creando.

### Probabilidad del compañero

- Los primeros jefes tienen más probabilidad y los siguientes menos.
- El rendimiento cuenta: ganar rápido y con mucha vida sube la probabilidad.
- Si no sale, se puede rejugar el escenario para intentarlo otra vez.

## Armaduras

- Son una capa visual sobre Lady: casco, pechera, etc.
- Cada pieza da un corazón verde, igual que en el original.
- Cada pieza cuenta por separado, así que una pieza suelta ya protege.

## Equipo y compañeros

- El principal es siempre **Lady**. Más adelante, al desbloquear perros, cada uno podría tener su historia personalizada.
- Hay 3 compañeros de apoyo además del principal.
- El equipo se puede cambiar antes de cada escenario.
- Los compañeros aportan pasivas, potenciadores y quizás sinergias. El detalle de cada uno se define cuando se diseñen los perros concretos.
- Los compañeros se consiguen derrotando al jefe correspondiente (ver recompensas).

## Elementos

- Los jefes podrían tener debilidades elementales, de modo que el compañero adecuado dé ventaja (ejemplo: un ataque de fuego contra un jefe débil al fuego).
- En la configuración del original, Lady es de fuego y Muna de agua.

## Abierto (sin decidir)

- Cómo funciona exactamente la debilidad elemental (multiplicador de daño, debilidad por jefe, otra cosa).
- Qué aporta cada compañero concreto.
- Qué ocurre cuando rival y jefe lanzan obstáculos y proyectiles a la vez, y cómo se equilibra.
- Historia y lore de cada escenario y de cada perro.
- Qué jefe y qué tema tiene cada escenario.
