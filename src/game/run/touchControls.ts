import Phaser from 'phaser'
import { ULTI_BAR_WIDTH, ULTI_BAR_Y } from './config'
import { HUD_DEPTH, HUD_STYLE } from './hud'

// Lo que muestra el boton satelite de accion (golpe, hueso...) segun el modo de partida.
export interface ActionView {
  label: string
  count: string
  enabled: boolean
}

// Lo que muestra el boton de habilidad: nombre del ataque elegido y ms que faltan para volver a usarlo.
export interface AbilityView {
  label: string
  left: number
  // Nivel de cada pasiva (se ven mas claras las que tienen nivel).
  passives: number[]
}

interface TouchControlsOptions {
  onJump(): void
  onAction(): void
  // Boton de habilidad: usa el ataque elegido.
  onAbility(): void
  onUlti(): void
}

export interface TouchControls {
  // Actualiza el satelite de accion (null: no hay ninguno en este modo).
  refresh(action: ActionView | null, ultiReady: boolean, ability: AbilityView): void
  destroy(): void
}

const JUMP_RADIUS = 52
// Distancia del boton de salto a los bordes. Va en la esquina inferior izquierda, entre el borde y Lady.
const MARGIN = 70
// Abajo a la derecha: el boton de habilidad (el ataque elegido) con tres pasivas pequenas orbitando a su alrededor.
// El ataque basico (golpe / hueso) es pequeno y va al lado del boton de salto, abajo a su derecha.
const ACTION_RADIUS = 28
const POWER_RADIUS = 34
const PASSIVE_RADIUS = 16
const PASSIVE_ALPHA = 0.35
const POWER_ORBIT_RADIUS = 56
// Margen del grupo de la derecha (mas pegado a la esquina que el salto) y opacidad en reposo: se ven poco y se iluminan al pulsar.
const POWER_MARGIN = 46
const POWER_REST_ALPHA = 0.5
// Angulos (grados) de las tres pasivas alrededor del boton de habilidad.
const PASSIVE_ANGLES = [80, 125, 170]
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
  let abilityRest = POWER_REST_ALPHA
  const action = makeButton(sx, sy, ACTION_RADIUS, options.onAction, () => actionRest).setVisible(false)
  action.disableInteractive()
  const actionLabel = scene.add.text(sx, sy - 7, '', { ...HUD_STYLE, fontSize: '10px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1)
  const actionCount = scene.add.text(sx, sy + 8, '', { ...HUD_STYLE, fontSize: '14px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1)

  // Habilidad: un solo boton grande en la esquina con el ataque elegido; mientras espera se apaga y muestra los segundos que faltan.
  const abilityButton = makeButton(px, py, POWER_RADIUS, options.onAbility, () => abilityRest)
  const abilityText = scene.add.text(px, py, '', { ...HUD_STYLE, fontSize: '13px', align: 'center' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1)
  // Pasivas: tres huecos pequenos orbitando; todavia sin efecto ni nivel (se desbloquean y mejoran mas adelante). No se pulsan.
  const passiveObjects: Phaser.GameObjects.GameObject[] = PASSIVE_ANGLES.flatMap((angle, i) => {
    const rad = Phaser.Math.DegToRad(angle)
    const x = px + POWER_ORBIT_RADIUS * Math.cos(rad)
    const y = py - POWER_ORBIT_RADIUS * Math.sin(rad)
    const circle = scene.add.circle(x, y, PASSIVE_RADIUS, BASE_FILL, BASE_ALPHA).setStrokeStyle(3, 0xffffff, 0.9).setDepth(BUTTON_DEPTH).setAlpha(PASSIVE_ALPHA)
    const text = scene.add.text(x, y, `P${i + 1}`, { ...HUD_STYLE, fontSize: '10px' }).setOrigin(0.5).setDepth(BUTTON_DEPTH + 1).setAlpha(PASSIVE_ALPHA + 0.2)
    return [circle, text]
  })

  let actionShown = false

  return {
    refresh(view, ultiReady, ability) {
      passiveObjects.forEach((object, k) => {
        if (object instanceof Phaser.GameObjects.Arc) object.setAlpha((ability.passives[k >> 1] ?? 0) > 0 ? 0.8 : PASSIVE_ALPHA)
      })
      abilityRest = ability.left > 0 ? POWER_REST_ALPHA * 0.5 : POWER_REST_ALPHA
      abilityButton.setAlpha(abilityRest)
      abilityText.setText(ability.left > 0 ? `${ability.label}\n${Math.ceil(ability.left / 1000)}` : ability.label)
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
      abilityButton.destroy()
      abilityText.destroy()
      passiveObjects.forEach((object) => object.destroy())
    },
  }
}
