import type Phaser from 'phaser'
import { LADY_RUN_SHEET } from '../loaders/ladyAssets'

export const LADY_RUN_ANIM = 'lady-run'

// El original muestra cada fotograma 130 ms.
const ORIGINAL_FRAME_MS = 130

export function createLadyAnimations(scene: Phaser.Scene): void {
  if (scene.anims.exists(LADY_RUN_ANIM)) return
  scene.anims.create({
    key: LADY_RUN_ANIM,
    frames: scene.anims.generateFrameNumbers(LADY_RUN_SHEET, { start: 0, end: 3 }),
    frameRate: 1000 / ORIGINAL_FRAME_MS,
    repeat: -1,
  })
}
