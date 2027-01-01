import type Phaser from 'phaser'
import skyUrl from '../assets/city/capas/ciudad-1-cielo.png'
import cloudsUrl from '../assets/city/capas/ciudad-2-nubes.png'
import district1Url from '../assets/city/barrios/barrio-1-aldea-medieval.png'
import district2Url from '../assets/city/barrios/barrio-2-aldea-industrial.png'
import district3Url from '../assets/city/barrios/barrio-3-pueblo-posadas.png'
import district4Url from '../assets/city/barrios/barrio-4-calle.png'
import district5Url from '../assets/city/barrios/barrio-5-mercado.png'
import lightsUrl from '../assets/city/capas/ciudad-4-luces.png'
import lanternsUrl from '../assets/city/capas/ciudad-5-faroles.png'
import redVillagerUrl from '../assets/city/aldeanos/aldeana-roja-caminar.png'
import blueVillagerUrl from '../assets/city/aldeanos/aldeana-azul-caminar.png'
import darkVillagerUrl from '../assets/city/aldeanos/aldeano-oscuro-caminar.png'

export const CITY_SKY = 'city-sky'
export const CITY_CLOUDS = 'city-clouds'
export const CITY_LIGHTS = 'city-lights'
export const CITY_LANTERNS_LAYER = 'city-lanterns'

// Barrios de la ciudad, en el orden en que se recorren. Cada imagen mide 1755x896, tiene el cielo
// transparente y los bordes ya fundidos para encadenarse con la siguiente (ver CityScenery).
export const CITY_DISTRICTS = [
  { key: 'city-district-1', url: district1Url },
  { key: 'city-district-2', url: district2Url },
  { key: 'city-district-3', url: district3Url },
  { key: 'city-district-4', url: district4Url },
  { key: 'city-district-5', url: district5Url },
] as const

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
export function loadCityAssets(scene: Phaser.Scene): void {
  scene.load.image(CITY_SKY, skyUrl)
  scene.load.image(CITY_CLOUDS, cloudsUrl)
  CITY_DISTRICTS.forEach(({ key, url }) => scene.load.image(key, url))
  scene.load.image(CITY_LIGHTS, lightsUrl)
  scene.load.image(CITY_LANTERNS_LAYER, lanternsUrl)
  loadVillagerAssets(scene)
}

// Hojas de los tres aldeanos (las usa tambien el escenario de ciudad por capas).
export function loadVillagerAssets(scene: Phaser.Scene): void {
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
