import desertStaticUrl from '../assets/desert/libre-desierto-estatica.webp'

export const DESERT_TEXTURE = 'desert-static'

// Imagen fija del desierto del Modo Libre (original, sin modificar): 860x440.
export function loadDesertAssets(scene) {
  scene.load.image(DESERT_TEXTURE, desertStaticUrl)
}
