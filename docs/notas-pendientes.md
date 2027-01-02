# Notas a tener en cuenta

Apuntadas el 2026-12-27, mientras se trabaja primero en efectos y animaciones y la infraestructura (cuentas, tienda, rankings) queda para despues.

## 1. La velocidad real del juego no es fija

En las pruebas cada escenario lleva escrita la velocidad del fondo (`BACKGROUND_SPEED = 120` px/s). En el juego real la velocidad sube con la partida. Los efectos anclados al fondo (humo, luces) y los que dependen del desplazamiento (lluvia, niebla, arena) tienen que seguir esa velocidad.

Pendiente: que la escena pase la velocidad a los efectos en vez de que cada escenario la tenga escrita dentro. Hacerlo antes de dar los escenarios por terminados.

## 2. Presupuesto para movil

El juego esta enfocado a movil, siempre en horizontal (no hay version vertical), y la lluvia, las particulas y las capas aditivas pesan. Rendimiento no medido hasta ahora en ningun escenario.

Pendiente: fijar una cifra de referencia (maximo de objetos por escenario) y medir en un movil real, en vez de descubrir el problema al final.

## 3. Los efectos deben convivir con lo que viene

Obstaculos, enemigos y poderes iran por la pista. Sus capas de dibujo (profundidad) tienen que encajar con las de los efectos. Hoy cada escenario usa numeros fijos en `DEPTH` (Lady en 10).

Pendiente: definir un orden de capas comun cuando se anadan obstaculos y enemigos.

## 4. Editor del laboratorio en movil

Decidido el 2027-01-02: en movil (horizontal) la tarjeta del juego ocupa toda la pantalla y el panel lateral desaparece. Los controles pasan a una franja fina arriba: reproducir y pausa como iconos, velocidad como un solo icono (cada toque sube o baja un paso) y Escenarios, Ambientacion, Obstaculos y Jugar como desplegables.

Pendiente: implementarlo (no hay codigo todavia).
