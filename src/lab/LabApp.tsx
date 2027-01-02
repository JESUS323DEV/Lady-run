import { useEffect, useRef, useState } from 'react'
import type Phaser from 'phaser'
import './lab.css'
import { useLab } from './useLab'
import { SECTIONS } from './sections'
import PreviewPane from './components/PreviewPane'
import PlaybackBar from './components/PlaybackBar'
import SectionNav from './components/SectionNav'
import CompactBar from './components/CompactBar'
import { useImmersive } from './useImmersive'
import { useCompact } from './useCompact'

// Laboratorio de Lady Run 2.0: previsualizacion (Phaser), reproduccion y pestañas con las
// secciones. La interfaz solo habla con la biblioteca grafica a traves de useLab. En movil apaisado
// (modo compacto) el juego ocupa toda la pantalla y los controles van en una franja arriba, con
// las secciones como desplegables.
export default function LabApp() {
  const gameRef = useRef<Phaser.Game | null>(null)
  const lab = useLab(gameRef)
  const immersive = useImmersive()
  const compact = useCompact()
  const [activeId, setActiveId] = useState(SECTIONS[0].id)
  // Seccion abierta en el desplegable del modo compacto (null: ninguna).
  const [openId, setOpenId] = useState<string | null>(null)
  const { Panel } = SECTIONS.find((section) => section.id === activeId) ?? SECTIONS[0]
  const openSection = SECTIONS.find((section) => section.id === openId)

  // Al salir del modo compacto (girar el movil) el desplegable no debe quedar abierto.
  useEffect(() => {
    if (!compact) setOpenId(null)
  }, [compact])

  // Al empezar una partida el desplegable se cierra para dejar el juego libre.
  useEffect(() => {
    if (lab.running) setOpenId(null)
  }, [lab.running])

  const classes = ['lab', compact ? 'lab-compact' : '', immersive.active ? 'lab-immersive' : ''].filter(Boolean).join(' ')

  return (
    <div className={classes}>
      {compact ? (
        <CompactBar lab={lab} sections={SECTIONS} openId={openId} onToggle={(id) => setOpenId(openId === id ? null : id)} />
      ) : (
        <header className="lab-title">Laboratorio Lady Run 2.0</header>
      )}
      <PreviewPane gameRef={gameRef} immersive={immersive} />
      {compact && openSection && !immersive.active && (
        <main className="lab-dropdown" id="lab-dropdown" aria-label={openSection.title}>
          <openSection.Panel lab={lab} />
        </main>
      )}
      {!compact && (
        <>
          <PlaybackBar lab={lab} />
          <SectionNav sections={SECTIONS} activeId={activeId} onSelect={setActiveId} />
          <main className="lab-panel" id="lab-tabpanel" role="tabpanel" aria-labelledby={`lab-tab-${activeId}`}>
            <Panel lab={lab} />
          </main>
        </>
      )}
    </div>
  )
}
