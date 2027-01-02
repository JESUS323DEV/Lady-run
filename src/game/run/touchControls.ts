import Phaser from 'phaser'
import { HUD_DEPTH, HUD_STYLE } from './hud'
import type { JumpStyle } from '../loaders/ladyAssets'

// Lo que muestra el boton satelite de accion (golpe, hueso...) segun el modo de partida.
export interface ActionView {
  label: string
  count: string
  enabled: boolean
}

interface TouchControlsOptions {
  onJump(): void
  onAction(): void
  onPower(style: JumpStyle): void
}

export interface TouchControls {
  // Actualiza el satelite de accion (null: no hay ninguno en este modo).
  refresh(action: ActionView | null): void
  destroy(): void
}

const JUMP_RADIUS = 52
const SATELLITE_RADIUS = 34
const ORBIT_RADIUS = 95
// Distancia del boton de salto a los bordes. Va en la esquina inferior izquierda, entre el borde y Lady.
const MARGIN = 70
// Angulo (grados, desde la derecha, en sentido antihorario) del primer satelite: justo encima del salto,
// porque a su derecha esta Lady. Los demas huecos se decidiran cuando haya mas poderes.
const ACTION_ANGLE = 90
// Poderes: el principal abajo a la derecha (algo mas pequeno que el de salto) y los demas orbitando a su alrededor.
const POWER_RADIUS = 46
const POWER_SATELLITE_RADIUS = 30
const POWER_ORBIT_RADIUS = 90
const POWERS: { style: JumpStyle; label: string; angle: number }[] = [
  { style: 'barril', label: 'Barril', angle: 0 },
  { style: 'picado', label: 'Picado', angle: 80 },
  { style: 'giro', label: 'Giro', angle: 125 },
  { style: 'rodada', label: 'Rodada', angle: 170 },
]
const BUTTON_DEPTH = HUD_DEPTH + 2

const BASE_FILL = 0x1b2a3a
const BASE_ALPHA = 0.72

// Botones tactiles: el de salto grande abajo a la izquierda y, orbitando a su alrededor, los satelites
// (poderes). Como en el original, pero dibujados en el lienzo del juego para el modo horizontal.
export function createTouchControls(scene: Phaser.Scene, options: TouchControlsOptions): TouchControls {
  const height = scene.scale.height
  const cx = MARGIN
  const cy = height - MARGIN

  const makeButton = (x: number, y: number, radius: number, onPress: () => void) => {
    const circle = scene.add
      .circle(x, y, radius, BASE_FILL, BASE_ALPHA)
      .setStrokeStyle(4, 0xffffff, 0.9)
      .setDepth(BUTTON_DEPTH)
      .setInteractive(new Phaser.Geom.Circle(radius, radius, radius), Phaser.Geom.Circle.Contains)
    circle.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      circle.setScale(0.92)
      onPress()
    })
    circle.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => circle.setScale(1))
    circle.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => circle.setScale(1))
    return circle
  }

  const jump = makeButton(cx, cy, JUMP_RADIUS, options.onJump)
  const jumpIcon = scene.add.text(cx, cy, '▲', { ...HUD_STYLE, fontSize: '40px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1)

  const angle = Phaser.Math.DegToRad(ACTION_ANGLE)
  const sx = cx + ORBIT_RADIUS * Math.cos(angle)
  const sy = cy - ORBIT_RADIUS * Math.sin(angle)
  const action = makeButton(sx, sy, SATELLITE_RADIUS, options.onAction).setVisible(false)
  action.disableInteractive()
  const actionLabel = scene.add.text(sx, sy - 9, '', { ...HUD_STYLE, fontSize: '14px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1)
  const actionCount = scene.add.text(sx, sy + 10, '', { ...HUD_STYLE, fontSize: '22px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1)

  // Poderes: el primero es el principal (angle 0, en la esquina inferior derecha) y el resto orbitan a su alrededor.
  const powerObjects: Phaser.GameObjects.GameObject[] = []
  const px = scene.scale.width - MARGIN
  POWERS.forEach(({ style, label, angle }, i) => {
    const main = i === 0
    const rad = Phaser.Math.DegToRad(angle)
    const x = main ? px : px + POWER_ORBIT_RADIUS * Math.cos(rad)
    const y = main ? cy : cy - POWER_ORBIT_RADIUS * Math.sin(rad)
    const button = makeButton(x, y, main ? POWER_RADIUS : POWER_SATELLITE_RADIUS, () => options.onPower(style))
    const text = scene.add.text(x, y, label, { ...HUD_STYLE, fontSize: main ? '16px' : '13px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1)
    powerObjects.push(button, text)
  })

  let actionShown = false

  return {
    refresh(view) {
      const show = view !== null
      if (show !== actionShown) {
        actionShown = show
        action.setVisible(show)
        actionLabel.setVisible(show)
        actionCount.setVisible(show)
        if (show) action.setInteractive()
        else action.disableInteractive()
      }
      if (!view) return
      actionLabel.setText(view.label)
      actionCount.setText(view.count)
      action.setAlpha(view.enabled ? 1 : 0.4)
      actionLabel.setAlpha(view.enabled ? 1 : 0.5)
      actionCount.setAlpha(view.enabled ? 1 : 0.5)
    },
    destroy() {
      jump.destroy()
      jumpIcon.destroy()
      action.destroy()
      actionLabel.destroy()
      actionCount.destroy()
      powerObjects.forEach((object) => object.destroy())
    },
  }
}
