import skyUrl from '../assets/city/capas/ciudad-1-cielo.png'
import cloudsUrl from '../assets/city/capas/ciudad-2-nubes.png'
import cityUrl from '../assets/city/capas/ciudad-3-ciudad.png'
import redVillagerUrl from '../assets/city/aldeanos/aldeana-roja-caminar.png'
import blueVillagerUrl from '../assets/city/aldeanos/aldeana-azul-caminar.png'
import darkVillagerUrl from '../assets/city/aldeanos/aldeano-oscuro-caminar.png'

export const CITY_SKY = 'city-sky'
export const CITY_CLOUDS = 'city-clouds'
export const CITY_LAYER = 'city-layer'

// Hojas de aldeanos: 6 fotogramas en una cuadricula de 362x724 (2172x724), mirando a la derecha.
// Los pies de todos los fotogramas estan en la fila ~511.
export const VILLAGER_FRAME = { width: 362, height: 724 }
export const VILLAGER_SHEETS = {
  red: 'villager-red',
  blue: 'villager-blue',
  dark: 'villager-dark',
}

// Capas de la ciudad medieval separadas (cielo, nubes, edificios, de 1752x898 aprox., se muestran
// a 860x440) y hojas de los tres aldeanos.
export function loadCityAssets(scene) {
  scene.load.image(CITY_SKY, skyUrl)
  scene.load.image(CITY_CLOUDS, cloudsUrl)
  scene.load.image(CITY_LAYER, cityUrl)
  scene.load.spritesheet(VILLAGER_SHEETS.red, redVillagerUrl, {
    frameWidth: VILLAGER_FRAME.width, frameHeight: VILLAGER_FRAME.height,
  })
  scene.load.spritesheet(VILLAGER_SHEETS.blue, blueVillagerUrl, {
    frameWidth: VILLAGER_FRAME.width, frameHeight: VILLAGER_FRAME.height,
  })
  scene.load.spritesheet(VILLAGER_SHEETS.dark, darkVillagerUrl, {
    frameWidth: VILLAGER_FRAME.width, frameHeight: VILLAGER_FRAME.height,
  })
}
