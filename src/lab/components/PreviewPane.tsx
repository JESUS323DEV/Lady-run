import type { RefObject } from 'react'
import type Phaser from 'phaser'
import PhaserGame from '../../game/PhaserGame'

interface PreviewPaneProps {
  gameRef: RefObject<Phaser.Game | null>
}

// Previsualizacion: el contenedor donde Phaser renderiza todo. Mantiene la proporcion del
// lienzo (860x440) y se queda visible mientras se usan los controles.
export default function PreviewPane({ gameRef }: PreviewPaneProps) {
  return (
    <section className="lab-preview" aria-label="Previsualización">
      <PhaserGame gameRef={gameRef} />
    </section>
  )
}
