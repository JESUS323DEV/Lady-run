import { useState } from 'react'
import { LADY_EVENTS } from '../game/testEvents.js'
import { SCENERIES, SCENERY_NAMES, DEFAULT_SCENERY } from '../game/scenery/sceneries.js'

// Controles de prueba: reproducir, pausar, escenario, clima y velocidad.
export default function LadyAnimationControls({ gameRef }) {
  const [speed, setSpeed] = useState(1)
  const [scenery, setScenery] = useState(DEFAULT_SCENERY)
  const [ambience, setAmbience] = useState(SCENERIES[DEFAULT_SCENERY].defaultAmbience ?? '')

  const emit = (event, value) => gameRef.current?.events.emit(event, value)

  const handleSpeed = (e) => {
    const value = Number(e.target.value)
    setSpeed(value)
    emit(LADY_EVENTS.SPEED, value)
  }

  const handleAmbience = (e) => {
    setAmbience(e.target.value)
    emit(LADY_EVENTS.AMBIENCE, e.target.value)
  }

  // Al cambiar de escenario, el clima vuelve al de por defecto de ese escenario.
  const handleScenery = (e) => {
    const name = e.target.value
    setScenery(name)
    setAmbience(SCENERIES[name].defaultAmbience ?? '')
    emit(LADY_EVENTS.SCENERY, name)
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
        Clima
        <select value={ambience} onChange={handleAmbience} disabled={SCENERIES[scenery].ambiences.length === 0}>
          {SCENERIES[scenery].ambiences.length === 0 && <option value="">sin clima</option>}
          {SCENERIES[scenery].ambiences.map((name) => (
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
