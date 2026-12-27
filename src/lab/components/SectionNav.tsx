// Pestañas de las secciones del laboratorio. Se desplazan en horizontal si no caben, asi que
// añadir categorias nuevas no obliga a rediseñarlas.
import type { Section } from '../sections'

interface SectionNavProps {
  sections: readonly Section[]
  activeId: string
  onSelect: (id: string) => void
}

export default function SectionNav({ sections, activeId, onSelect }: SectionNavProps) {
  return (
    <nav className="lab-nav" aria-label="Secciones">
      <div className="lab-tabs" role="tablist">
        {sections.map((section) => {
          const active = section.id === activeId
          return (
            <button
              key={section.id}
              id={`lab-tab-${section.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="lab-tabpanel"
              className={active ? 'lab-tab lab-tab-active' : 'lab-tab'}
              onClick={() => onSelect(section.id)}
            >
              {section.title}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
