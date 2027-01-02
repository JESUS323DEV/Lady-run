// Franja fina de arriba para el movil apaisado: reproducir y pausa como iconos, velocidad con
// menos y mas (cada toque mueve un paso) y las secciones como botones que abren un desplegable.
import type { Lab } from '../useLab'
import type { Section } from '../sections'
import { MinusIcon, PauseIcon, PlayIcon, PlusIcon } from './Icons'

const SPEED_MIN = 0.25
const SPEED_MAX = 3
const SPEED_STEP = 0.25

interface CompactBarProps {
  lab: Lab
  sections: readonly Section[]
  openId: string | null
  onToggle: (id: string) => void
}

export default function CompactBar({ lab, sections, openId, onToggle }: CompactBarProps) {
  return (
    <header className="lab-topbar" aria-label="Controles">
      <div className="lab-topbar-group" role="group" aria-label="Reproducción">
        <button
          type="button"
          className={lab.playing ? 'lab-icon-button lab-button-active' : 'lab-icon-button'}
          aria-label="Reproducir"
          aria-pressed={lab.playing}
          onClick={lab.play}
        >
          <PlayIcon />
        </button>
        <button
          type="button"
          className={lab.playing ? 'lab-icon-button' : 'lab-icon-button lab-button-active'}
          aria-label="Pausar"
          aria-pressed={!lab.playing}
          onClick={lab.pause}
        >
          <PauseIcon />
        </button>
      </div>
      <div className="lab-topbar-group" role="group" aria-label="Velocidad">
        <button
          type="button"
          className="lab-icon-button"
          aria-label="Bajar velocidad"
          disabled={lab.speed <= SPEED_MIN}
          onClick={() => lab.changeSpeed(Math.max(SPEED_MIN, lab.speed - SPEED_STEP))}
        >
          <MinusIcon />
        </button>
        <span className="lab-topbar-speed">{`x${lab.speed}`}</span>
        <button
          type="button"
          className="lab-icon-button"
          aria-label="Subir velocidad"
          disabled={lab.speed >= SPEED_MAX}
          onClick={() => lab.changeSpeed(Math.min(SPEED_MAX, lab.speed + SPEED_STEP))}
        >
          <PlusIcon />
        </button>
      </div>
      <nav className="lab-topbar-sections" aria-label="Secciones">
        {sections.map((section) => {
          const open = section.id === openId
          return (
            <button
              key={section.id}
              type="button"
              className={open ? 'lab-topbar-section lab-topbar-section-open' : 'lab-topbar-section'}
              aria-expanded={open}
              aria-controls="lab-dropdown"
              onClick={() => onToggle(section.id)}
            >
              {section.title}
            </button>
          )
        })}
      </nav>
    </header>
  )
}
