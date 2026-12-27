import { useEffect, useRef, type RefObject } from 'react'
import Phaser from 'phaser'
import { createGameConfig } from './gameConfig'

interface PhaserGameProps {
  gameRef: RefObject<Phaser.Game | null>
}

// Contenedor React de la instancia de Phaser.
// El efecto crea el juego al montar y lo destruye al desmontar. En StrictMode
// React monta, desmonta y vuelve a montar: el cleanup evita instancias duplicadas.
// `gameRef` expone la instancia activa a otros componentes (p. ej. controles de prueba).
export default function PhaserGame({ gameRef }: PhaserGameProps) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const game = new Phaser.Game(createGameConfig(hostRef.current))
    gameRef.current = game
    return () => {
      gameRef.current = null
      game.destroy(true)
    }
  }, [gameRef])

  return <div ref={hostRef} className="phaser-host" />
}
