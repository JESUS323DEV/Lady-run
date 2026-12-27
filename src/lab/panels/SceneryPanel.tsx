import { useState } from 'react'
import { CATEGORY_LABELS, SCENERY_LABELS, labelOf } from '../labels'
import type { SceneryCategory } from '../useLab'
import type { PanelProps } from '../sections'

// Escenarios agrupados por categoria en un acordeon: pulsar una categoria solo la despliega (y
// cierra la anterior); elegir una variante es lo que cambia el escenario de la previsualizacion.
export default function SceneryPanel({ lab }: PanelProps) {
  // Empieza abierta la categoria del escenario que se esta viendo.
  const [openCategory, setOpenCategory] = useState<SceneryCategory | null>(lab.category)

  return (
    <div className="lab-accordion">
      {lab.categories.map((category) => {
        const open = category === openCategory
        const bodyId = `lab-category-${category}`
        return (
          <section key={category} className="lab-accordion-item">
            <button
              type="button"
              className={open ? 'lab-accordion-header lab-accordion-header-open' : 'lab-accordion-header'}
              aria-expanded={open}
              aria-controls={bodyId}
              onClick={() => setOpenCategory(open ? null : category)}
            >
              {labelOf(CATEGORY_LABELS, category)}
            </button>
            {open && (
              <div id={bodyId} className="lab-choices lab-accordion-body" role="radiogroup" aria-label={labelOf(CATEGORY_LABELS, category)}>
                {lab.variantsOf(category).map((name) => {
                  const active = name === lab.scenery
                  return (
                    <button
                      key={name}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={active ? 'lab-choice lab-choice-active' : 'lab-choice'}
                      onClick={() => lab.changeScenery(name)}
                    >
                      {labelOf(SCENERY_LABELS, name)}
                    </button>
                  )
                })}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
