import { useRef } from 'react'
import PhaserGame from './game/PhaserGame.jsx'
import LadyAnimationControls from './ui/LadyAnimationControls.jsx'

export default function App() {
  const gameRef = useRef(null)

  return (
    <div className="app">
      <PhaserGame gameRef={gameRef} />
      <LadyAnimationControls gameRef={gameRef} />
    </div>
  )
}
