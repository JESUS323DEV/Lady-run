// Reproduccion: reproducir, pausar y velocidad. Siempre visible, fuera de las pestañas.
import type { Lab } from '../useLab'
import RangeField from './RangeField'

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
      <RangeField label="Velocidad" min={0.25} max={3} step={0.25} value={lab.speed} format={(v) => `x${v}`} onChange={lab.changeSpeed} />
    </section>
  )
}
