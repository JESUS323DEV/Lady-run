import type Phaser from 'phaser'
import type { SceneryName } from './scenery/sceneries'
import type { TimeName, WeatherName } from './scenery/ambiences'
import type { ObstacleId } from './obstacles/registry'
import type { ObstacleSettings } from './obstacles/types'
import type { RunMode } from './run/config'
import type { PowerStyle } from './run/abilities'
import type { UltiId } from './run/ultis'

// Eventos que usan los controles de prueba (React) para hablar con la escena (Phaser).
export interface LadyEventNames {
  readonly PLAY: 'lady:play'
  readonly PAUSE: 'lady:pause'
  readonly SPEED: 'lady:speed'
  readonly TIME: 'lady:time'
  readonly WEATHER: 'lady:weather'
  readonly SCENERY: 'lady:scenery'
  readonly OBSTACLE: 'lady:obstacle'
  readonly OBSTACLE_SETTINGS: 'lady:obstacle-settings'
  readonly RUN_START: 'lady:run-start'
  readonly RUN_STOP: 'lady:run-stop'
  readonly ULTI: 'lady:ulti'
  readonly ABILITY: 'lady:ability'
  readonly PASSIVE: 'lady:passive'
}

export const LADY_EVENTS: LadyEventNames = {
  PLAY: 'lady:play',
  PAUSE: 'lady:pause',
  SPEED: 'lady:speed',
  TIME: 'lady:time',
  WEATHER: 'lady:weather',
  SCENERY: 'lady:scenery',
  OBSTACLE: 'lady:obstacle',
  OBSTACLE_SETTINGS: 'lady:obstacle-settings',
  RUN_START: 'lady:run-start',
  RUN_STOP: 'lady:run-stop',
  ULTI: 'lady:ulti',
  ABILITY: 'lady:ability',
  PASSIVE: 'lady:passive',
}

// Argumentos que lleva cada evento. Phaser tipa los suyos como any; estas funciones fijan los
// de Lady Run en un solo sitio para que quien emite y quien escucha no puedan desacordarse.
export interface LadyEventArgs {
  'lady:play': []
  'lady:pause': []
  'lady:speed': [multiplier: number]
  'lady:time': [time: TimeName]
  'lady:weather': [weather: WeatherName]
  'lady:scenery': [scenery: SceneryName]
  'lady:obstacle': [obstacle: ObstacleId]
  'lady:obstacle-settings': [settings: ObstacleSettings]
  'lady:run-start': [mode: RunMode]
  'lady:run-stop': []
  'lady:ulti': [ulti: UltiId]
  'lady:ability': [ability: PowerStyle]
  'lady:passive': [index: number, level: number]
}

export type LadyEventName = keyof LadyEventArgs

export function emitLadyEvent<E extends LadyEventName>(
  events: Phaser.Events.EventEmitter,
  event: E,
  ...args: LadyEventArgs[E]
): void {
  events.emit(event, ...args)
}

export function onLadyEvent<E extends LadyEventName>(
  events: Phaser.Events.EventEmitter,
  event: E,
  handler: (...args: LadyEventArgs[E]) => void,
  context: object,
): void {
  events.on(event, handler, context)
}

export function offLadyEvent<E extends LadyEventName>(
  events: Phaser.Events.EventEmitter,
  event: E,
  handler: (...args: LadyEventArgs[E]) => void,
  context: object,
): void {
  events.off(event, handler, context)
}
