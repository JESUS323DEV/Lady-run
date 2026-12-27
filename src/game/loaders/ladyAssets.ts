import type Phaser from 'phaser'
import ladyRunSheetUrl from '../assets/lady/lady-run-sheet.png'

export const LADY_RUN_SHEET = 'lady-run'

// Hoja derivada de lady-1.webp del juego original (WebP animado de 4 fotogramas,
// 250x200, 130 ms cada uno), con los fotogramas colocados en fila sin cambiar pixeles.
export const LADY_FRAME_WIDTH = 250
export const LADY_FRAME_HEIGHT = 200

export function loadLadyAssets(scene: Phaser.Scene): void {
  scene.load.spritesheet(LADY_RUN_SHEET, ladyRunSheetUrl, {
    frameWidth: LADY_FRAME_WIDTH,
    frameHeight: LADY_FRAME_HEIGHT,
  })
}
