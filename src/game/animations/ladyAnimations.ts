import type Phaser from 'phaser'
import { LADY_RUN_SHEET, MUNA_RUN_SHEET } from '../loaders/ladyAssets'

export const LADY_RUN_ANIM = 'lady-run'
export const MUNA_RUN_ANIM = 'muna-run'

// El original muestra cada fotograma 130 ms.
const ORIGINAL_FRAME_MS = 130

function createRunAnimation(scene: Phaser.Scene, key: string, sheet: string): void {
  if (scene.anims.exists(key)) return
  scene.anims.create({
    key,
    frames: scene.anims.generateFrameNumbers(sheet, { start: 0, end: 3 }),
    frameRate: 1000 / ORIGINAL_FRAME_MS,
    repeat: -1,
  })
}

export function createLadyAnimations(scene: Phaser.Scene): void {
  createRunAnimation(scene, LADY_RUN_ANIM, LADY_RUN_SHEET)
  createRunAnimation(scene, MUNA_RUN_ANIM, MUNA_RUN_SHEET)
}
