import type { PanelProps } from '../sections'
import ChoiceGroup from '../components/ChoiceGroup'
import { DOUBLE_JUMP_OPTIONS } from '../labels'

// Prototipos de partida: Modo Libre (obstaculos al azar) y las fases del Historia.
export default function RunPanel({ lab }: PanelProps) {
  return (
    <>
    <ChoiceGroup label="Doble salto (prueba)" options={DOUBLE_JUMP_OPTIONS} value={lab.doubleJump} onChange={lab.changeDoubleJump} />
    <div className="lab-field">
      <span className="lab-field-label">Modo Libre (prototipo)</span>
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
      <p className="lab-help">
        Toca la pantalla del juego (o el botón grande de salto, o espacio) para saltar. En el aire puedes dar un segundo salto. Los
        obstáculos dependen del escenario elegido en la pestaña Escenarios.
      </p>
      <p className="lab-help">
        Historia, fase 1: recorrido de 1.000 m con obstáculos como en el Modo Libre. Esquivar saltando da energía (los
        aéreos no dan; perfecto +2 si saltas justo antes del choque, normal +1; un salto que esquiva una pareja da 3 si
        es perfecto, 1 si es normal).
      </p>
      <p className="lab-help">
        La primera vez que aparece Muna es un tutorial: el juego se para y pulsas el botón satélite Golpe (o W, o X, o
        tocas la pantalla). Las siguientes veces el juego no se para: Muna se queda unos segundos lanzando obstáculos
        que se suman a los normales, y la golpeas con el botón Golpe. Cada toque gasta 1 de energía y, si acierta, le
        quita 1 de vida (tiene 20). Tras el primer acierto empieza a esquivar con saltos y pasos, y los toques en ese
        momento fallan. La fase acaba al vencerla o al llegar a los 1.000 m.
      </p>
      <p className="lab-help">
        Historia, jefe (prueba): Muna se queda a la derecha lanzando obstáculos terrestres. Lanza huesos con el botón satélite
        Hueso (o W, o X): destruyen obstáculos y le quitan vida.
      </p>
    </div>
    </>
  )
}
