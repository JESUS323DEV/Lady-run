import type Phaser from 'phaser'
import ladyRunSheetUrl from '../assets/lady/lady-run-sheet.png'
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
  scene.load.spritesheet(MUNA_RUN_SHEET, munaRunSheetUrl, {
    frameWidth: LADY_FRAME_WIDTH,
    frameHeight: LADY_FRAME_HEIGHT,
  })
}
