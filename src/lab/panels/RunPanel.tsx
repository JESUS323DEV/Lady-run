import type { PanelProps } from '../sections'

// Prototipo de Modo Libre: una partida en el escenario, la hora y el clima elegidos.
export default function RunPanel({ lab }: PanelProps) {
  return (
    <div className="lab-field">
      <span className="lab-field-label">Modo Libre (prototipo)</span>
      <div className="lab-playback-buttons">
        <button type="button" className={lab.running ? 'lab-button' : 'lab-button lab-button-active'} onClick={lab.startRun}>
          {lab.running ? 'Reiniciar partida' : 'Empezar partida'}
        </button>
        <button type="button" className="lab-button" disabled={!lab.running} onClick={lab.stopRun}>
          Salir
        </button>
      </div>
      <p className="lab-help">
        Toca la pantalla del juego (o pulsa espacio) para saltar. En el aire puedes dar un segundo salto. Los
        obstáculos dependen del escenario elegido en la pestaña Escenarios.
      </p>
    </div>
  )
}
