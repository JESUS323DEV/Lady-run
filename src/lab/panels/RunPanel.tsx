import Accordion from '../components/Accordion'
import ChoiceGroup from '../components/ChoiceGroup'
import RangeField from '../components/RangeField'
import { ABILITY_LABELS, ULTI_LABELS, toOptions } from '../labels'
import type { PanelProps } from '../sections'
import AmbiencePanel from './AmbiencePanel'
import SceneryPanel from './SceneryPanel'

type RunSectionId = 'modo' | 'escenario' | 'ambientacion' | 'ataque' | 'pasivas' | 'ulti' | 'ayuda'

const PASSIVE_NAMES = ['P1 Alcance del rayo', 'P2 Grosor del rayo', 'P3 Duración del rayo']

const RUN_SECTIONS: { id: RunSectionId; title: string }[] = [
  { id: 'modo', title: 'Modo de juego' },
  { id: 'escenario', title: 'Escenario' },
  { id: 'ambientacion', title: 'Ambientación' },
  { id: 'ataque', title: 'Ataque' },
  { id: 'pasivas', title: 'Pasivas (niveles)' },
  { id: 'ulti', title: 'Ulti' },
  { id: 'ayuda', title: 'Ayuda' },
]

// Todo lo necesario antes de jugar, en secciones desplegables: modo de juego, escenario, ambientación y ulti.
export default function RunPanel({ lab }: PanelProps) {
  const renderBody = (id: RunSectionId, bodyId: string) => {
    switch (id) {
      case 'modo':
        return (
          <div id={bodyId} className="lab-field lab-accordion-body">
            <div className="lab-playback-buttons">
              <button type="button" className={lab.running ? 'lab-button' : 'lab-button lab-button-active'} onClick={() => lab.startRun('libre')}>
                {lab.running ? 'Reiniciar Modo Libre' : 'Empezar Modo Libre'}
              </button>
              <button type="button" className="lab-button" onClick={() => lab.startRun('fase1')}>
                Historia: fase 1
              </button>
              <button type="button" className="lab-button" onClick={() => lab.startRun('jefe')}>
                Historia: jefe (prueba)
              </button>
              <button type="button" className="lab-button" disabled={!lab.running} onClick={lab.stopRun}>
                Salir
              </button>
            </div>
          </div>
        )
      case 'escenario':
        return (
          <div id={bodyId} className="lab-accordion-body">
            <SceneryPanel lab={lab} />
          </div>
        )
      case 'ambientacion':
        return (
          <div id={bodyId} className="lab-accordion-body">
            <AmbiencePanel lab={lab} />
          </div>
        )
      case 'ataque':
        return (
          <div id={bodyId} className="lab-accordion-body">
            <ChoiceGroup label="Ataque del botón de habilidad (prueba)" options={toOptions(lab.abilities, ABILITY_LABELS)} value={lab.ability} onChange={lab.changeAbility} />
          </div>
        )
      case 'pasivas':
        return (
          <div id={bodyId} className="lab-accordion-body">
            {PASSIVE_NAMES.map((name, index) => (
              <RangeField key={name} label={name} min={0} max={lab.passiveMax} step={1} value={lab.passives[index] ?? 0} format={(value) => `Nivel ${value}`} onChange={(level) => lab.changePassive(index, level)} />
            ))}
            <p className="lab-help">Rayo de Barril: P1 alcance, P2 grosor y P3 duración. Sale al acabar el ataque y destruye lo que toca.</p>
          </div>
        )
      case 'ulti':
        return (
          <div id={bodyId} className="lab-accordion-body">
            <ChoiceGroup label="Ulti (prueba)" options={toOptions(lab.ultis, ULTI_LABELS)} value={lab.ulti} onChange={lab.changeUlti} />
          </div>
        )
      case 'ayuda':
        return (
          <div id={bodyId} className="lab-field lab-accordion-body">
            <p className="lab-help">
              Toca la pantalla del juego (o el botón grande de salto, o espacio) para saltar. En el aire puedes dar un segundo salto. Los
              obstáculos dependen del escenario elegido.
            </p>
            <p className="lab-help">
              Historia, fase 1: recorrido de 1.000 m con obstáculos como en el Modo Libre. Esquivar saltando da energía (los aéreos no dan;
              perfecto +2 si saltas justo antes del choque, normal +1; un salto que esquiva una pareja da 3 si es perfecto, 1 si es normal).
            </p>
            <p className="lab-help">
              La primera vez que aparece Muna es un tutorial: el juego se para y pulsas el botón Golpe (o W, o X, o tocas la pantalla). Las
              siguientes veces Muna se queda unos segundos lanzando obstáculos que se suman a los normales, y la golpeas con el botón Golpe.
              Cada toque gasta 1 de energía y, si acierta, le quita 1 de vida (tiene 20). La fase acaba al vencerla o al llegar a los 1.000 m.
            </p>
            <p className="lab-help">
              Historia, jefe (prueba): Muna se queda a la derecha lanzando obstáculos terrestres. Lanza huesos con el botón Hueso (o W, o X):
              destruyen obstáculos y le quitan vida.
            </p>
          </div>
        )
    }
  }

  return <Accordion sections={RUN_SECTIONS} initialOpen="modo" idPrefix="lab-run" renderBody={renderBody} />
}
