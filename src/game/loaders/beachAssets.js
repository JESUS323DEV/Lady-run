import beachUrl from '../assets/beach/playa.png'

export const BEACH_TEXTURE = 'beach'

// Imagen de la playa (original, sin modificar): 1672x941. No es un bucle limpio: el escenario
// la repite en espejo para que el desplazamiento no tenga costura.
export function loadBeachAssets(scene) {
  scene.load.image(BEACH_TEXTURE, beachUrl)
}
