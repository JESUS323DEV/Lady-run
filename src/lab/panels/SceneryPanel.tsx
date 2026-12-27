import Accordion from '../components/Accordion'
import { CATEGORY_LABELS, SCENERY_LABELS, labelOf } from '../labels'
import type { PanelProps } from '../sections'

// Escenarios agrupados por categoria en un acordeon: pulsar una categoria solo la despliega (y
// cierra la anterior); elegir una variante es lo que cambia el escenario de la previsualizacion.
export default function SceneryPanel({ lab }: PanelProps) {
  return (
    <Accordion
      sections={lab.categories.map((category) => ({ id: category, title: labelOf(CATEGORY_LABELS, category) }))}
      // Empieza abierta la categoria del escenario que se esta viendo.
      initialOpen={lab.category}
      idPrefix="lab-category"
      renderBody={(category, bodyId) => (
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
    />
  )
}
