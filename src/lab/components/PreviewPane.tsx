import type { RefObject } from 'react'
import type Phaser from 'phaser'
import PhaserGame from '../../game/PhaserGame'
import type { Immersive } from '../useImmersive'

interface PreviewPaneProps {
  gameRef: RefObject<Phaser.Game | null>
  immersive: Immersive
}

// Previsualizacion: el contenedor donde Phaser renderiza todo. Mantiene la proporcion del
// lienzo (860x440) y se queda visible mientras se usan los controles.
export default function PreviewPane({ gameRef, immersive }: PreviewPaneProps) {
  return (
    <section className="lab-preview" aria-label="Previsualización">
      <PhaserGame gameRef={gameRef} />
      {immersive.active && (
        <button type="button" className="lab-button lab-fullscreen-button" onClick={immersive.exit}>
          Salir
        </button>
      )}
      {!immersive.active && immersive.supported && (
        <button type="button" className="lab-button lab-fullscreen-button" onClick={immersive.enter}>
          Pantalla completa
        </button>
      )}
    </section>
  )
}
