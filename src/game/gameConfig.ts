import Phaser from 'phaser'
import ForestScene from './scenes/ForestScene'

// Resolucion logica base: la misma proporcion que el fondo original (860x440), pensada para
// el movil en horizontal. Es un punto de partida para las pruebas, no una decision final.
export const GAME_WIDTH = 860
export const GAME_HEIGHT = 440

export function createGameConfig(parent: HTMLElement | null): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#1a1a2e',
    // Pixel art: filtro vecino mas cercano y posiciones redondeadas.
    pixelArt: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [ForestScene],
  }
}
