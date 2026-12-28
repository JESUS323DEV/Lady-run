import type { ComponentType } from 'react'
import type { Lab } from './useLab'
import SceneryPanel from './panels/SceneryPanel'
import AmbiencePanel from './panels/AmbiencePanel'
import ObstaclePanel from './panels/ObstaclePanel'
import RunPanel from './panels/RunPanel'

// Secciones del laboratorio, en el orden de las pestañas. Cada una es {id, title, Panel}, y el
// panel recibe el objeto `lab` de useLab. Para añadir una categoria nueva basta con crear su
// panel y registrarlo aqui.
export interface PanelProps {
  lab: Lab
}

export interface Section {
  id: string
  title: string
  Panel: ComponentType<PanelProps>
}

export const SECTIONS: Section[] = [
  { id: 'escenarios', title: 'Escenarios', Panel: SceneryPanel },
  { id: 'ambientacion', title: 'Ambientación', Panel: AmbiencePanel },
  { id: 'obstaculos', title: 'Obstáculos', Panel: ObstaclePanel },
  { id: 'jugar', title: 'Jugar', Panel: RunPanel },
]
