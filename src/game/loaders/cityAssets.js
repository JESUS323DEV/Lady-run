import cityStaticUrl from '../assets/city/libre-ciudad-estatica.webp'

export const CITY_TEXTURE = 'city-static'

// Imagen fija de la ciudad medieval del Modo Libre (original, sin modificar): 860x440, 85 KB.
export function loadCityAssets(scene) {
  scene.load.image(CITY_TEXTURE, cityStaticUrl)
}
