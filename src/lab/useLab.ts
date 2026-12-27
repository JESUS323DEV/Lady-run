import { useCallback, useState, type RefObject } from 'react'
import type Phaser from 'phaser'
import { LADY_EVENTS, emitLadyEvent, type LadyEventArgs, type LadyEventName } from '../game/testEvents'
import {
  SCENERIES,
  SCENERY_CATEGORIES,
  sceneriesOf,
  DEFAULT_SCENERY,
  DEFAULT_TIME,
  DEFAULT_WEATHER,
  type SceneryName,
} from '../game/scenery/sceneries'
import type { TimeName, WeatherName } from '../game/scenery/ambiences'
import type { SceneryCategory } from '../game/scenery/types'

// Los nombres de la biblioteca que usa la interfaz: el resto de archivos de lab/ los toman de aqui.
export type { SceneryName, SceneryCategory, TimeName, WeatherName }

// Lo que los paneles reciben: estado actual, lo que admite el escenario elegido y las acciones.
export interface Lab {
  playing: boolean
  speed: number
  scenery: SceneryName
  time: TimeName
  weather: WeatherName
  categories: SceneryCategory[]
  category: SceneryCategory
  // Variantes (escenarios) de una categoria.
  variantsOf(category: SceneryCategory): SceneryName[]
  times: TimeName[]
  weathers: WeatherName[]
  play(): void
  pause(): void
  changeSpeed(value: number): void
  changeScenery(value: SceneryName): void
  changeTime(value: TimeName): void
  changeWeather(value: WeatherName): void
}

// Estado del laboratorio y unico punto de contacto con la biblioteca grafica: aqui se leen los
// registros (escenarios, horas, climas) y se emiten los eventos de prueba hacia la escena. Los
// paneles reciben este objeto y no importan nada de `game/`.
export function useLab(gameRef: RefObject<Phaser.Game | null>): Lab {
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [scenery, setScenery] = useState(DEFAULT_SCENERY)
  const [time, setTime] = useState(DEFAULT_TIME)
  const [weather, setWeather] = useState(DEFAULT_WEATHER)

  const emit = useCallback(
    <E extends LadyEventName>(event: E, ...args: LadyEventArgs[E]) => {
      const game = gameRef.current
      if (game) emitLadyEvent(game.events, event, ...args)
    },
    [gameRef],
  )

  const play = useCallback(() => {
    setPlaying(true)
    emit(LADY_EVENTS.PLAY)
  }, [emit])

  const pause = useCallback(() => {
    setPlaying(false)
    emit(LADY_EVENTS.PAUSE)
  }, [emit])

  const changeSpeed = useCallback((value: number) => {
    setSpeed(value)
    emit(LADY_EVENTS.SPEED, value)
  }, [emit])

  const changeScenery = useCallback((value: SceneryName) => {
    setScenery(value)
    emit(LADY_EVENTS.SCENERY, value)
  }, [emit])

  const changeTime = useCallback((value: TimeName) => {
    setTime(value)
    emit(LADY_EVENTS.TIME, value)
  }, [emit])

  const changeWeather = useCallback((value: WeatherName) => {
    setWeather(value)
    emit(LADY_EVENTS.WEATHER, value)
  }, [emit])

  return {
    playing,
    speed,
    scenery,
    time,
    weather,
    // Lo que admite el escenario elegido.
    categories: SCENERY_CATEGORIES,
    category: SCENERIES[scenery].category,
    variantsOf: sceneriesOf,
    times: SCENERIES[scenery].times,
    weathers: SCENERIES[scenery].weathers,
    play,
    pause,
    changeSpeed,
    changeScenery,
    changeTime,
    changeWeather,
  }
}
