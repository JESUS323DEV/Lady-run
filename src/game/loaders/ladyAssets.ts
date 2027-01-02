import type Phaser from 'phaser'
import ladyRunSheetUrl from '../assets/lady/lady-run-sheet.png'
import jumpNormalUrl from '../assets/lady/salto/normal.png'
import jumpFlipUrl from '../assets/lady/salto/voltereta.png'
import jumpBarrelUrl from '../assets/lady/salto/barril.png'
import jumpSpinUrl from '../assets/lady/salto/giro.png'
import jumpDiveUrl from '../assets/lady/salto/picado.png'
import jumpRollUrl from '../assets/lady/salto/rodada.png'
import hurtUrl from '../assets/lady/salto/dano.png'
import munaRunSheetUrl from '../assets/lady/muna-run-sheet.png'
import walkAwayAUrl from '../assets/lady/se-va-a.png'
import walkAwayBUrl from '../assets/lady/se-va-b.png'
import walkAwayCUrl from '../assets/lady/se-va-c.png'

export const LADY_RUN_SHEET = 'lady-run'
// Muna (el enemigo de la fase 1): misma estructura de hoja que Lady, derivada de muna-1.webp y muna-2.webp del original.
export const MUNA_RUN_SHEET = 'muna-run'

// Hoja derivada de lady-1.webp del juego original (WebP animado de 4 fotogramas,
// 250x200, 130 ms cada uno), con los fotogramas colocados en fila sin cambiar pixeles.
// La hoja trae 4 fotogramas de carrera (0 a 3) y la pose de salto (4), derivada de lady-2.webp del original.
export const LADY_JUMP_FRAME = 4
export const LADY_FRAME_WIDTH = 250
export const LADY_FRAME_HEIGHT = 200

// Saltos de Lady: una hoja por estilo, con fotogramas de 300x300 en fila, recortados de hojas generadas (fondo magenta quitado, perro a la
// escala de la carrera) y con el perro centrado en horizontal. Los fotogramas de los extremos apoyan en el suelo y los de en medio se alinean por
// el centro del cuerpo, para que no parezca que el perro se encoge en el aire.
// - normal: salto de un toque (8 fotogramas: agachada, despegue, subida, cima, caida y aterrizaje).
// - voltereta: giro completo hacia atras (6 fotogramas), sin uso por ahora (el doble salto es un salto normal).
// - barril, giro y picado: saltos acrobaticos usados como poderes (6 fotogramas cada uno). El picado termina
//   cayendo en vertical con la cabeza abajo, asi que no acaba en postura de carrera.
// - rodada: voltereta hacia delante sobre el suelo (6 fotogramas). `onGround` indica que todos sus fotogramas apoyan en el suelo en vez de
//   alinearse por el centro del cuerpo.
// - dano: reaccion al recibir un golpe en el suelo (6 fotogramas, de la carrera al gesto de dolor y de vuelta a la carrera).
export const LADY_JUMP_FRAME_SIZE = 300
export type JumpStyle = 'normal' | 'voltereta' | 'barril' | 'giro' | 'picado' | 'rodada' | 'dano'
export const LADY_JUMP_STYLES: Record<JumpStyle, { key: string; url: string; frames: number; onGround: boolean }> = {
  normal: { key: 'lady-jump-normal', url: jumpNormalUrl, frames: 8, onGround: false },
  voltereta: { key: 'lady-jump-voltereta', url: jumpFlipUrl, frames: 6, onGround: false },
  barril: { key: 'lady-jump-barril', url: jumpBarrelUrl, frames: 6, onGround: false },
  giro: { key: 'lady-jump-giro', url: jumpSpinUrl, frames: 6, onGround: false },
  picado: { key: 'lady-jump-picado', url: jumpDiveUrl, frames: 6, onGround: false },
  rodada: { key: 'lady-jump-rodada', url: jumpRollUrl, frames: 6, onGround: true },
  dano: { key: 'lady-hurt', url: hurtUrl, frames: 6, onGround: true },
}

// Lady de espaldas alejandose, en tres etapas de distancia (cada imagen es mas pequena que la anterior): se usan en orden
// mientras camina hacia una salida del escenario. Vienen de HighLoop (personajes/lady-habitacion/se-va-a, b y c).
export const WALK_AWAY_FRAMES = [
  { key: 'lady-se-va-a', url: walkAwayAUrl },
  { key: 'lady-se-va-b', url: walkAwayBUrl },
  { key: 'lady-se-va-c', url: walkAwayCUrl },
]

export function loadLadyAssets(scene: Phaser.Scene): void {
  WALK_AWAY_FRAMES.forEach(({ key, url }) => scene.load.image(key, url))
  scene.load.spritesheet(LADY_RUN_SHEET, ladyRunSheetUrl, {
    frameWidth: LADY_FRAME_WIDTH,
    frameHeight: LADY_FRAME_HEIGHT,
  })
  Object.values(LADY_JUMP_STYLES).forEach(({ key, url }) => {
    scene.load.spritesheet(key, url, { frameWidth: LADY_JUMP_FRAME_SIZE, frameHeight: LADY_JUMP_FRAME_SIZE })
  })
  scene.load.spritesheet(MUNA_RUN_SHEET, munaRunSheetUrl, {
    frameWidth: LADY_FRAME_WIDTH,
    frameHeight: LADY_FRAME_HEIGHT,
  })
}
