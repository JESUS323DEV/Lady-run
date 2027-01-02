import { useCallback, useEffect, useState, type RefObject } from 'react'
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
import {
  OBSTACLE_CATEGORIES,
  obstaclesOf,
  getObstacle,
  type ObstacleDef,
  type ObstacleId,
} from '../game/obstacles/registry'
import type { ObstacleCategory, ObstacleSettings } from '../game/obstacles/types'
import { PASSIVE_MAX, PASSIVE_START, type RunMode } from '../game/run/config'
import { POWER_STYLES, type PowerStyle } from '../game/run/abilities'
import { ULTI_IDS, type UltiId } from '../game/run/ultis'

// Los nombres de la biblioteca que usa la interfaz: el resto de archivos de lab/ los toman de aqui.
export type { SceneryName, SceneryCategory, TimeName, WeatherName }
export type { ObstacleCategory, ObstacleDef, ObstacleId, ObstacleSettings }

// Valores de los ajustes mientras no hay ningun obstaculo elegido (no se muestran).
const NO_OBSTACLE_SETTINGS: ObstacleSettings = { scale: 1, height: 0, travelSpeed: 0, animationSpeed: 1 }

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
  obstacleCategories: ObstacleCategory[]
  obstaclesOf(category: ObstacleCategory): ObstacleDef[]
  // Obstaculo mostrado en la previsualizacion (null: ninguno) y sus ajustes.
  obstacle: ObstacleId | null
  obstacleSettings: ObstacleSettings
  selectObstacle(id: ObstacleId): void
  changeObstacleSetting(key: keyof ObstacleSettings, value: number): void
  // Partida del prototipo de Modo Libre en curso.
  running: boolean
  startRun(mode: RunMode): void
  // Ulti que se usa en la partida (prueba).
  ulti: UltiId
  ultis: UltiId[]
  changeUlti(id: UltiId): void
  // Ataque del boton de habilidad (prueba).
  ability: PowerStyle
  abilities: PowerStyle[]
  passiveMax: number
  changeAbility(style: PowerStyle): void
  // Nivel de las tres pasivas (prueba).
  passives: number[]
  changePassive(index: number, level: number): void
  stopRun(): void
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
  const [running, setRunning] = useState(false)
  const [ulti, setUlti] = useState<UltiId>('picado')
  const [ability, setAbility] = useState<PowerStyle>('barril')
  const [passives, setPassives] = useState<number[]>([PASSIVE_START, PASSIVE_START, PASSIVE_START])
  const [obstacle, setObstacle] = useState<ObstacleId | null>(null)
  const [obstacleSettings, setObstacleSettings] = useState<ObstacleSettings>(NO_OBSTACLE_SETTINGS)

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
    // Cambiar de escenario reinicia la escena y termina la partida en curso.
    setRunning(false)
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

  // Elegir un obstaculo parte de sus valores por defecto.
  const selectObstacle = useCallback((id: ObstacleId) => {
    const { defaults } = getObstacle(id)
    setObstacle(id)
    setObstacleSettings(defaults)
    emit(LADY_EVENTS.OBSTACLE, id)
    emit(LADY_EVENTS.OBSTACLE_SETTINGS, defaults)
  }, [emit])

  const changeObstacleSetting = useCallback((key: keyof ObstacleSettings, value: number) => {
    const next = { ...obstacleSettings, [key]: value }
    setObstacleSettings(next)
    emit(LADY_EVENTS.OBSTACLE_SETTINGS, next)
  }, [emit, obstacleSettings])

  // Durante una partida, espacio y flecha arriba son del juego. Si no, el boton que tenga el foco (por
  // ejemplo "Reiniciar partida", el ultimo que se pulso) lo recibiria como un clic al soltar la tecla y
  // reiniciaria la partida a cada salto. Phaser sigue recibiendo la tecla: esto solo anula la accion del navegador.
  useEffect(() => {
    if (!running) return
    const keepForGame = (event: KeyboardEvent) => {
      if (event.code === 'Space' || event.code === 'ArrowUp') event.preventDefault()
    }
    window.addEventListener('keydown', keepForGame)
    window.addEventListener('keyup', keepForGame)
    return () => {
      window.removeEventListener('keydown', keepForGame)
      window.removeEventListener('keyup', keepForGame)
    }
  }, [running])

  // Empezar parte siempre de la reproduccion activa, para que la partida no arranque en pausa.
  const startRun = useCallback((mode: RunMode) => {
    setPlaying(true)
    setRunning(true)
    emit(LADY_EVENTS.PLAY)
    emit(LADY_EVENTS.RUN_START, mode)
  }, [emit])

  const changeUlti = useCallback((id: UltiId) => {
    setUlti(id)
    emit(LADY_EVENTS.ULTI, id)
  }, [emit])

  const changeAbility = useCallback((style: PowerStyle) => {
    setAbility(style)
    emit(LADY_EVENTS.ABILITY, style)
  }, [emit])

  const changePassive = useCallback((index: number, level: number) => {
    setPassives((current) => current.map((value, i) => (i === index ? level : value)))
    emit(LADY_EVENTS.PASSIVE, index, level)
  }, [emit])

  const stopRun = useCallback(() => {
    setRunning(false)
    emit(LADY_EVENTS.RUN_STOP)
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
    running,
    startRun,
    stopRun,
    ulti,
    ultis: ULTI_IDS,
    changeUlti,
    ability,
    abilities: POWER_STYLES,
    passiveMax: PASSIVE_MAX,
    changeAbility,
    passives,
    changePassive,
    obstacleCategories: OBSTACLE_CATEGORIES,
    obstaclesOf,
    obstacle,
    obstacleSettings,
    selectObstacle,
    changeObstacleSetting,
    play,
    pause,
    changeSpeed,
    changeScenery,
    changeTime,
    changeWeather,
  }
}
