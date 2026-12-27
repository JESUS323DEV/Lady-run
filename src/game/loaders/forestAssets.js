import forestStaticUrl from '../assets/forest/libre-bosque-estatica.webp'

export const FOREST_TEXTURE = 'forest-static'

// Imagen fija del bosque del Modo Libre (original, sin modificar): 860x440, 75 KB.
// Sustituye al WebP animado de 13 MB, cuyo desplazamiento ya viene "cocinado" a una sola velocidad.
export function loadForestAssets(scene) {
  scene.load.image(FOREST_TEXTURE, forestStaticUrl)
}
