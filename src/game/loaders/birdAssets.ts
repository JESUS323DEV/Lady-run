import type Phaser from 'phaser'
import sparrowUrl from '../assets/birds/gorrion.png'
import pigeonUrl from '../assets/birds/paloma.png'
import gullUrl from '../assets/birds/gaviota.png'

// Hojas de aves (las saca tools/fondos/aves.mjs de la hoja del generador): una por especie, con
// celdas de 104x90 y 6 columnas. Cada fila es una animacion y el centro de masa del pajaro esta en el
// centro de la celda, asi que no tiemblan al animarse. Todos miran a la derecha.
export const BIRD_FRAME = { width: 104, height: 90 }
export const BIRD_COLUMNS = 6

export type BirdSpecies = 'gorrion' | 'paloma' | 'gaviota'
export type BirdAnimation = 'idle' | 'walk' | 'takeoff' | 'fly' | 'land'

export const BIRD_ANIMATIONS: Record<BirdAnimation, { row: number; frames: number }> = {
  idle: { row: 0, frames: 4 },
  walk: { row: 1, frames: 6 },
  takeoff: { row: 2, frames: 4 },
  fly: { row: 3, frames: 6 },
  land: { row: 4, frames: 4 },
}

// `feetBelowCenter`: lo que hay del centro de la celda a los pies, en pixeles de la hoja.
export const BIRD_SPECIES: Record<BirdSpecies, { texture: string; url: string; feetBelowCenter: number }> = {
  gorrion: { texture: 'bird-gorrion', url: sparrowUrl, feetBelowCenter: 22.7 },
  paloma: { texture: 'bird-paloma', url: pigeonUrl, feetBelowCenter: 28.1 },
  gaviota: { texture: 'bird-gaviota', url: gullUrl, feetBelowCenter: 34.8 },
}

export const BIRD_SPECIES_NAMES: BirdSpecies[] = ['gorrion', 'paloma', 'gaviota']

export function birdAnimationKey(species: BirdSpecies, animation: BirdAnimation): string {
  return `${BIRD_SPECIES[species].texture}-${animation}`
}

export function loadBirdAssets(scene: Phaser.Scene): void {
  BIRD_SPECIES_NAMES.forEach((name) => {
    const { texture, url } = BIRD_SPECIES[name]
    scene.load.spritesheet(texture, url, { frameWidth: BIRD_FRAME.width, frameHeight: BIRD_FRAME.height })
  })
}
