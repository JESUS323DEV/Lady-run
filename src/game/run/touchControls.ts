import Phaser from 'phaser'
import { HUD_DEPTH, HUD_STYLE } from './hud'

// Lo que muestra el boton satelite de accion (golpe, hueso...) segun el modo de partida.
export interface ActionView {
  label: string
  count: string
  enabled: boolean
}

interface TouchControlsOptions {
  onJump(): void
  onAction(): void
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
    },
  }
}
