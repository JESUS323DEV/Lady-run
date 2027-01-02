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
  refresh(action: ActionView | null, ultiReady: boolean, cooldowns: Partial<Record<JumpStyle, number>>): void
  destroy(): void
}

const JUMP_RADIUS = 52
// Distancia del boton de salto a los bordes. Va en la esquina inferior izquierda, entre el borde y Lady.
const MARGIN = 70
// Abajo a la derecha: el poder principal (Barril) en el centro y los demas poderes orbitando a su alrededor.
// El ataque basico (golpe / hueso) es pequeno y va al lado del boton de salto, abajo a su derecha.
const ACTION_RADIUS = 28
const POWER_RADIUS = 34
const POWER_SATELLITE_RADIUS = 22
const POWER_ORBIT_RADIUS = 64
// Margen del grupo de la derecha (mas pegado a la esquina que el salto) y opacidad en reposo: se ven poco y se iluminan al pulsar.
const POWER_MARGIN = 46
const POWER_REST_ALPHA = 0.5
const POWERS: { style: JumpStyle; label: string }[] = [
  { style: 'barril', label: 'Barril' },
  { style: 'picado', label: 'Picado' },
  { style: 'giro', label: 'Giro' },
  { style: 'rodada', label: 'Rodada' },
]
// Angulos de los huecos de poder: 0 es el principal (en la esquina) y el resto orbitan a su alrededor.
const SLOT_ANGLES = [0, 80, 125, 170]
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

  const makeButton = (x: number, y: number, radius: number, onPress: () => void, rest: () => number = () => 1) => {
    const circle = scene.add
      .circle(x, y, radius, BASE_FILL, BASE_ALPHA)
      .setStrokeStyle(4, 0xffffff, 0.9)
      .setDepth(BUTTON_DEPTH)
      .setInteractive(new Phaser.Geom.Circle(radius, radius, radius), Phaser.Geom.Circle.Contains)
    circle.setAlpha(rest())
    circle.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      circle.setScale(0.92).setAlpha(1)
      onPress()
    })
    circle.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => circle.setScale(1).setAlpha(rest()))
    circle.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => circle.setScale(1).setAlpha(rest()))
    return circle
  }

  const jump = makeButton(cx, cy, JUMP_RADIUS, options.onJump)
  const jumpIcon = scene.add.text(cx, cy, '▲', { ...HUD_STYLE, fontSize: '40px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1)

  const px = scene.scale.width - POWER_MARGIN
  const py = height - POWER_MARGIN
  const ultiX = scene.scale.width / 2 + ULTI_BAR_WIDTH / 2 + ULTI_RADIUS + 8
  const ultiY = Math.min(ULTI_BAR_Y, height - ULTI_RADIUS - 4)
  const ulti = makeButton(ultiX, ultiY, ULTI_RADIUS, options.onUlti).setFillStyle(0x6a4a00, 0.9).setStrokeStyle(3, 0xffd54f, 1).setAlpha(0.4)
  ulti.disableInteractive()
  const ultiLabel = scene.add.text(ultiX, ultiY, 'ULTI', { ...HUD_STYLE, fontSize: '12px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1).setAlpha(0.5)
  let ultiShown = false
  const sx = cx + JUMP_RADIUS + ACTION_RADIUS * 0.7
  const sy = height - ACTION_RADIUS - 2
  let actionRest = POWER_REST_ALPHA
  const action = makeButton(sx, sy, ACTION_RADIUS, options.onAction, () => actionRest).setVisible(false)
  action.disableInteractive()
  const actionLabel = scene.add.text(sx, sy - 7, '', { ...HUD_STYLE, fontSize: '10px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1)
  const actionCount = scene.add.text(sx, sy + 8, '', { ...HUD_STYLE, fontSize: '14px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1)

  // Poderes: cuatro huecos fijos, cada uno con su poder (el principal grande en la esquina y tres orbitando). Mientras espera, el boton
  // se apaga y muestra el nombre y los segundos que faltan.
  const powerObjects: Phaser.GameObjects.GameObject[] = []
  interface PowerSlot {
    button: Phaser.GameObjects.Arc
    text: Phaser.GameObjects.Text
    main: boolean
    style: JumpStyle
    rest: number
  }
  const slots: PowerSlot[] = []
  const labelOf = (style: JumpStyle): string => POWERS.find((power) => power.style === style)?.label ?? style
  SLOT_ANGLES.forEach((angle, i) => {
    const main = angle === 0
    const rad = Phaser.Math.DegToRad(angle)
    const x = main ? px : px + POWER_ORBIT_RADIUS * Math.cos(rad)
    const y = main ? py : py - POWER_ORBIT_RADIUS * Math.sin(rad)
    const slot: PowerSlot = {
      button: makeButton(x, y, main ? POWER_RADIUS : POWER_SATELLITE_RADIUS, () => options.onPower(POWERS[i].style), () => slots[i]?.rest ?? POWER_REST_ALPHA),
      text: scene.add.text(x, y, '', { ...HUD_STYLE, fontSize: main ? '13px' : '10px', align: 'center' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1).setAlpha(0.8),
      main,
      style: POWERS[i].style,
      rest: POWER_REST_ALPHA,
    }
    slots.push(slot)
    powerObjects.push(slot.button, slot.text)
  })

  let actionShown = false

  return {
    refresh(view, ultiReady, cooldowns) {
      const order = POWERS.map((power) => power.style)
      slots.forEach((slot, i) => {
        const style = order[i]
        const left = cooldowns[style] ?? 0
        slot.style = style
        slot.rest = left > 0 ? POWER_REST_ALPHA * 0.5 : POWER_REST_ALPHA
        slot.button.setAlpha(slot.rest)
        slot.text.setText(left > 0 ? `${labelOf(style)}\n${Math.ceil(left / 1000)}` : labelOf(style))
      })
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
      actionRest = view.enabled ? POWER_REST_ALPHA : POWER_REST_ALPHA * 0.5
      action.setAlpha(actionRest)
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
