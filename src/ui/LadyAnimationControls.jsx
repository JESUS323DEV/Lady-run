import { useState } from 'react'
import { LADY_EVENTS } from '../game/testEvents.js'
import {
  SCENERIES,
  SCENERY_NAMES,
  DEFAULT_SCENERY,
  DEFAULT_TIME,
  DEFAULT_WEATHER,
} from '../game/scenery/sceneries.js'

// Controles de prueba: reproducir, pausar, escenario, hora, clima y velocidad.
export default function LadyAnimationControls({ gameRef }) {
  const [speed, setSpeed] = useState(1)
  const [scenery, setScenery] = useState(DEFAULT_SCENERY)
  const [time, setTime] = useState(DEFAULT_TIME)
  const [weather, setWeather] = useState(DEFAULT_WEATHER)

  const emit = (event, value) => gameRef.current?.events.emit(event, value)

  const handleSpeed = (e) => {
    const value = Number(e.target.value)
    setSpeed(value)
    emit(LADY_EVENTS.SPEED, value)
  }

  const handleTime = (e) => {
    setTime(e.target.value)
    emit(LADY_EVENTS.TIME, e.target.value)
  }

  const handleWeather = (e) => {
    setWeather(e.target.value)
    emit(LADY_EVENTS.WEATHER, e.target.value)
  }

  const handleScenery = (e) => {
    setScenery(e.target.value)
    emit(LADY_EVENTS.SCENERY, e.target.value)
  }

  return (
    <div className="lady-controls">
      <button type="button" onClick={() => emit(LADY_EVENTS.PLAY)}>Reproducir</button>
      <button type="button" onClick={() => emit(LADY_EVENTS.PAUSE)}>Pausar</button>
      <label className="lady-controls-field">
        Escenario
        <select value={scenery} onChange={handleScenery}>
          {SCENERY_NAMES.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
      </label>
      <label className="lady-controls-field">
        Hora
        <select value={time} onChange={handleTime}>
          {SCENERIES[scenery].times.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
      </label>
      <label className="lady-controls-field">
        Clima
        <select value={weather} onChange={handleWeather}>
          {SCENERIES[scenery].weathers.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>
      </label>
      <label className="lady-controls-speed">
        Velocidad
        <input type="range" min="0.25" max="3" step="0.25" value={speed} onChange={handleSpeed} />
        <span>x{speed}</span>
      </label>
    </div>
  )
}
