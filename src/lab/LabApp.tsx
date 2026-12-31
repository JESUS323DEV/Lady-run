import { useRef, useState } from 'react'
import type Phaser from 'phaser'
import './lab.css'
import { useLab } from './useLab'
import { SECTIONS } from './sections'
import PreviewPane from './components/PreviewPane'
import PlaybackBar from './components/PlaybackBar'
import SectionNav from './components/SectionNav'
import { useImmersive } from './useImmersive'

// Laboratorio de Lady Run 2.0: previsualizacion (Phaser), reproduccion y pestañas con las
// secciones. La interfaz solo habla con la biblioteca grafica a traves de useLab.
export default function LabApp() {
  const gameRef = useRef<Phaser.Game | null>(null)
  const lab = useLab(gameRef)
  const immersive = useImmersive()
  const [activeId, setActiveId] = useState(SECTIONS[0].id)
  const { Panel } = SECTIONS.find((section) => section.id === activeId) ?? SECTIONS[0]

  return (
    <div className={immersive.active ? 'lab lab-immersive' : 'lab'}>
      <header className="lab-title">Laboratorio Lady Run 2.0</header>
      <PreviewPane gameRef={gameRef} immersive={immersive} />
      <PlaybackBar lab={lab} />
      <SectionNav sections={SECTIONS} activeId={activeId} onSelect={setActiveId} />
      <main className="lab-panel" id="lab-tabpanel" role="tabpanel" aria-labelledby={`lab-tab-${activeId}`}>
        <Panel lab={lab} />
      </main>
    </div>
  )
}
