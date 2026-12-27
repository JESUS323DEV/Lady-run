import { useState } from 'react'
import { LADY_EVENTS } from '../game/testEvents.js'
import { AMBIENCE_NAMES, DEFAULT_AMBIENCE } from '../game/scenery/cityAmbiences.js'

// Controles de prueba: reproducir, pausar, cambiar la velocidad y el ambiente de la ciudad.
export default function LadyAnimationControls({ gameRef }) {
  const [speed, setSpeed] = useState(1)
  const [ambience, setAmbience] = useState(DEFAULT_AMBIENCE)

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

  return (
    <div className="lady-controls">
      <button type="button" onClick={() => emit(LADY_EVENTS.PLAY)}>Reproducir</button>
      <button type="button" onClick={() => emit(LADY_EVENTS.PAUSE)}>Pausar</button>
      <label className="lady-controls-ambience">
        Clima
        <select value={ambience} onChange={handleAmbience}>
          {AMBIENCE_NAMES.map((name) => (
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
