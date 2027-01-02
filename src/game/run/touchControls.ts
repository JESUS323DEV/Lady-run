import Phaser from 'phaser'
import { ULTI_BAR_WIDTH, ULTI_BAR_Y } from './config'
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
  onUlti(): void
}

export interface TouchControls {
  // Actualiza el satelite de accion (null: no hay ninguno en este modo).
  refresh(action: ActionView | null, ultiReady: boolean): void
  destroy(): void
}

const JUMP_RADIUS = 52
// Distancia del boton de salto a los bordes. Va en la esquina inferior izquierda, entre el borde y Lady.
const MARGIN = 70
// Abajo a la derecha: el boton central es la accion (golpe / hueso) y los poderes orbitan a su alrededor.
const POWER_RADIUS = 46
const POWER_SATELLITE_RADIUS = 30
const POWER_ORBIT_RADIUS = 90
const POWERS: { style: JumpStyle; label: string; angle: number }[] = [
  { style: 'picado', label: 'Picado', angle: 80 },
  { style: 'giro', label: 'Giro', angle: 125 },
  { style: 'rodada', label: 'Rodada', angle: 170 },
]
// Boton de la ulti: redondo, al final (derecha) de la barra de ulti; solo se puede pulsar con la barra llena.
const ULTI_RADIUS = 24
const BUTTON_DEPTH = HUD_DEPTH + 2

const BASE_FILL = 0x1b2a3a
const BASE_ALPHA = 0.72

// Botones tactiles: el de salto grande abajo a la izquierda y, abajo a la derecha, el de accion con los
// poderes orbitando. Como en el original, pero dibujados en el lienzo del juego para el modo horizontal.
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

  const px = scene.scale.width - MARGIN
  const ultiX = scene.scale.width / 2 + ULTI_BAR_WIDTH / 2 + ULTI_RADIUS + 8
  const ultiY = Math.min(ULTI_BAR_Y, height - ULTI_RADIUS - 4)
  const ulti = makeButton(ultiX, ultiY, ULTI_RADIUS, options.onUlti).setFillStyle(0x6a4a00, 0.9).setStrokeStyle(3, 0xffd54f, 1).setAlpha(0.4)
  ulti.disableInteractive()
  const ultiLabel = scene.add.text(ultiX, ultiY, 'ULTI', { ...HUD_STYLE, fontSize: '12px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1).setAlpha(0.5)
  let ultiShown = false
  const sx = px
  const sy = cy
  const action = makeButton(sx, sy, POWER_RADIUS, options.onAction).setVisible(false)
  action.disableInteractive()
  const actionLabel = scene.add.text(sx, sy - 9, '', { ...HUD_STYLE, fontSize: '16px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1)
  const actionCount = scene.add.text(sx, sy + 10, '', { ...HUD_STYLE, fontSize: '22px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1)

  // Poderes: orbitan alrededor del boton de accion.
  const powerObjects: Phaser.GameObjects.GameObject[] = []
  POWERS.forEach(({ style, label, angle }) => {
    const rad = Phaser.Math.DegToRad(angle)
    const x = px + POWER_ORBIT_RADIUS * Math.cos(rad)
    const y = cy - POWER_ORBIT_RADIUS * Math.sin(rad)
    const button = makeButton(x, y, POWER_SATELLITE_RADIUS, () => options.onPower(style))
    const text = scene.add.text(x, y, label, { ...HUD_STYLE, fontSize: '13px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1)
    powerObjects.push(button, text)
  })

  let actionShown = false

  return {
    refresh(view, ultiReady) {
      if (ultiReady !== ultiShown) {
        ultiShown = ultiReady
        ulti.setAlpha(ultiReady ? 1 : 0.4)
        ultiLabel.setAlpha(ultiReady ? 1 : 0.5)
        if (ultiReady) ulti.setInteractive()
        else ulti.disableInteractive()
      }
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
      ulti.destroy()
      ultiLabel.destroy()
      action.destroy()
      actionLabel.destroy()
      actionCount.destroy()
      powerObjects.forEach((object) => object.destroy())
    },
  }
}
