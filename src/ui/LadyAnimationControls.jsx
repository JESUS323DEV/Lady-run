import { useState } from 'react'
import { LADY_EVENTS } from '../game/testEvents.js'

// Controles de prueba: reproducir, pausar y cambiar la velocidad de la animacion.
export default function LadyAnimationControls({ gameRef }) {
  const [speed, setSpeed] = useState(1)

  const emit = (event, value) => gameRef.current?.events.emit(event, value)

  const handleSpeed = (e) => {
    const value = Number(e.target.value)
    setSpeed(value)
    emit(LADY_EVENTS.SPEED, value)
  }

  return (
    <div className="lady-controls">
      <button type="button" onClick={() => emit(LADY_EVENTS.PLAY)}>Reproducir</button>
      <button type="button" onClick={() => emit(LADY_EVENTS.PAUSE)}>Pausar</button>
      <label className="lady-controls-speed">
        Velocidad
        <input type="range" min="0.25" max="3" step="0.25" value={speed} onChange={handleSpeed} />
        <span>x{speed}</span>
      </label>
    </div>
  )
}
