// Reproduccion: reproducir, pausar y velocidad. Siempre visible, fuera de las pestañas.
import type { Lab } from '../useLab'

interface PlaybackBarProps {
  lab: Lab
}

export default function PlaybackBar({ lab }: PlaybackBarProps) {
  return (
    <section className="lab-playback" aria-label="Reproducción">
      <div className="lab-playback-buttons">
        <button
          type="button"
          className={lab.playing ? 'lab-button lab-button-active' : 'lab-button'}
          aria-pressed={lab.playing}
          onClick={lab.play}
        >
          Reproducir
        </button>
        <button
          type="button"
          className={lab.playing ? 'lab-button' : 'lab-button lab-button-active'}
          aria-pressed={!lab.playing}
          onClick={lab.pause}
        >
          Pausar
        </button>
      </div>
      <label className="lab-speed">
        <span className="lab-field-label">Velocidad</span>
        <input
          className="lab-speed-range"
          type="range"
          min="0.25"
          max="3"
          step="0.25"
          value={lab.speed}
          onChange={(e) => lab.changeSpeed(Number(e.target.value))}
        />
        <output className="lab-speed-value">x{lab.speed}</output>
      </label>
    </section>
  )
}
