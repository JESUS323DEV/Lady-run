import Accordion from '../components/Accordion'
import ObstacleThumb from '../components/ObstacleThumb'
import RangeField from '../components/RangeField'
import { OBSTACLE_CATEGORY_LABELS, labelOf } from '../labels'
import type { PanelProps } from '../sections'

// Obstaculos agrupados por categoria en un acordeon, con un catalogo de tarjetas en cada una. Al
// elegir uno aparece en la previsualizacion y se activan sus cuatro ajustes independientes.
export default function ObstaclePanel({ lab }: PanelProps) {
  const selected = lab.obstacle
  const settings = lab.obstacleSettings
  const first = lab.obstacleCategories[0] ?? null

  return (
    <>
      <Accordion
        sections={lab.obstacleCategories.map((category) => ({ id: category, title: labelOf(OBSTACLE_CATEGORY_LABELS, category) }))}
        initialOpen={first}
        idPrefix="lab-obstacle-category"
        renderBody={(category, bodyId) => (
          <div id={bodyId} className="lab-cards lab-accordion-body" role="radiogroup" aria-label={labelOf(OBSTACLE_CATEGORY_LABELS, category)}>
            {lab.obstaclesOf(category).map((obstacle) => {
              const active = obstacle.id === selected
              return (
                <button
                  key={obstacle.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={active ? 'lab-card lab-card-active' : 'lab-card'}
                  onClick={() => lab.selectObstacle(obstacle.id)}
                >
                  <ObstacleThumb obstacle={obstacle} />
                  <span className="lab-card-name">{obstacle.name}</span>
                </button>
              )
            })}
          </div>
        )}
      />
      {selected && (
        <div className="lab-field">
          <span className="lab-field-label">Ajustes del obstáculo</span>
          <RangeField
            label="Escala"
            min={0.25}
            max={2}
            step={0.05}
            value={settings.scale}
            format={(v) => `x${v.toFixed(2)}`}
            onChange={(v) => lab.changeObstacleSetting('scale', v)}
          />
          <RangeField
            label="Altura"
            min={0}
            max={250}
            step={5}
            value={settings.height}
            format={(v) => `${v} px`}
            onChange={(v) => lab.changeObstacleSetting('height', v)}
          />
          <RangeField
            label="Desplazamiento"
            min={0}
            max={400}
            step={10}
            value={settings.travelSpeed}
            format={(v) => `${v} px/s`}
            onChange={(v) => lab.changeObstacleSetting('travelSpeed', v)}
          />
          <RangeField
            label="Animación"
            min={0.25}
            max={3}
            step={0.05}
            value={settings.animationSpeed}
            format={(v) => `x${v.toFixed(2)}`}
            onChange={(v) => lab.changeObstacleSetting('animationSpeed', v)}
          />
        </div>
      )}
    </>
  )
}
