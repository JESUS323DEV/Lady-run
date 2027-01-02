import type Phaser from 'phaser'
import type { NightLiftTarget } from '../effects/index'
import type { Climate } from './climate'
import type { TimeName, WeatherName } from './ambiences'
import type { SceneryName } from './sceneries'

// Una salida pulsada: a que escenario lleva y el punto de pantalla al que camina Lady.
export interface SceneryExit {
  to: SceneryName
  door: { x: number; y: number }
}

// Lo que la escena necesita de cualquier escenario parallax.
export interface Scenery {
  readonly climate: Climate
  // Personajes que el escenario aporta para aclararlos de noche.
  readonly liftTargets: readonly NightLiftTarget[]
  setTime(name: TimeName): void
  setWeather(name: WeatherName): void
  // `multiplier` es el ritmo del mundo (camino y obstaculos). `backgroundMultiplier`, si el escenario separa el fondo del camino,
  // es el del fondo (por defecto el mismo): en una partida el fondo no acelera.
  setSpeed(multiplier: number, backgroundMultiplier?: number): void
  setPaused(paused: boolean): void
  update(delta: number): void
  // Opcional: cuantos px esta Lady por encima del suelo (al saltar). El escenario puede mover sus capas
  // un poco en consecuencia (parallax vertical).
  setLift?(pixels: number): void
  // Cuanto baja el suelo (el camino) en pantalla por ese parallax vertical, en px. Los obstaculos bajan lo mismo.
  groundShift?(): number
  // Opcional: la salida (puente, puerta) que hay en un punto de pantalla, si la hay.
  exitAt?(x: number, y: number): SceneryExit | undefined
}

// Orden de dibujado que el escenario reserva para la sombra y para Lady.
export interface SceneryDepth {
  SHADOW: number
  LADY: number
}

// Categorias en las que se agrupan los escenarios en la interfaz.
export type SceneryCategory = 'ciudad' | 'minas' | 'pradera'

// Ficha de un escenario registrado en sceneries.ts.
export interface SceneryDef {
  category: SceneryCategory,
  // Altura (y de pantalla) del camino: alli apoyan los pies de Lady y la base de los obstaculos.
  groundY: number
  load(scene: Phaser.Scene): void
  create(scene: Phaser.Scene): Scenery
  depth: SceneryDepth
  times: TimeName[]
  weathers: WeatherName[]
}
