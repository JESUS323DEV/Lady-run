import type Phaser from 'phaser'
import skyUrl from '../assets/sky/cielo.png'
import cloudsUrl from '../assets/sky/nubes.png'
import minesDesertUrl from '../assets/mines-desert/paisaje.png'
import minesDesert2Url from '../assets/mines-desert-2/paisaje.png'
import minesForestUrl from '../assets/mines-forest/paisaje.png'
import minesSnowUrl from '../assets/mines-snow/paisaje.png'
import meadowUrl from '../assets/meadow/paisaje.png'
import cityFarUrl from '../assets/city/capas-nuevas/ciudadela.png'
import cityStreetUrl from '../assets/city/capas-nuevas/callejon.png'
import cityStreet2Url from '../assets/city/capas-nuevas/calle-2.png'
import cityOutskirtsUrl from '../assets/city/capas-nuevas/afueras.png'
import cityWorkshopUrl from '../assets/city/capas-nuevas/taller.png'
import cityMarketUrl from '../assets/city/capas-nuevas/mercado.png'
import { loadVillagerAssets } from './cityAssets'
import cityPlazaUrl from '../assets/city/capas-nuevas/plaza.png'
import cityWallUrl from '../assets/city/capas-nuevas/muralla.png'
import cityOutskirtsLightsUrl from '../assets/city/capas-nuevas/afueras-luces.png'
import cityWorkshopLightsUrl from '../assets/city/capas-nuevas/taller-luces.png'
import cityMarketLightsUrl from '../assets/city/capas-nuevas/mercado-luces.png'
import cityPlazaLightsUrl from '../assets/city/capas-nuevas/plaza-luces.png'
import cityStreetLightsUrl from '../assets/city/capas-nuevas/callejon-luces.png'
import cityStreet2LightsUrl from '../assets/city/capas-nuevas/calle-2-luces.png'
import cityWallLightsUrl from '../assets/city/capas-nuevas/muralla-luces.png'
import cityFarLightsUrl from '../assets/city/capas-nuevas/ciudadela-luces.png'
import cityStreet3Url from '../assets/city/capas-nuevas/calle-3.png'
import { loadBirdAssets } from './birdAssets'
import cityGroundUrl from '../assets/city/capas-nuevas/suelo.png'
import meadowRangeUrl from '../assets/meadow-layers/cordillera.png'
import meadowSnowyUrl from '../assets/meadow-layers/nevadas.png'
import meadowVillageUrl from '../assets/meadow-layers/aldea.png'
import meadowFarmUrl from '../assets/meadow-layers/granja.png'
import meadowBushesUrl from '../assets/meadow-layers/arbustos.png'
import meadowVineyardUrl from '../assets/meadow-layers/vinedo.png'
import meadowPostsUrl from '../assets/meadow-layers/postes.png'
import meadowPostsLightsUrl from '../assets/meadow-layers/postes-luces.png'
import meadowBridgeUrl from '../assets/meadow-layers/puente.png'
import meadowEmptyUrl from '../assets/meadow-layers/vacio.png'
import meadowRiverUrl from '../assets/agua/rio-pradera.png'
import meadowGroundUrl from '../assets/meadow-layers/suelo.png'

export const SKY_TEXTURE = 'layered-sky'
export const CLOUDS_TEXTURE = 'layered-clouds'

// Paisajes parallax (1755x896, sin cielo). Se muestran a 860x440. El cielo y las nubes son
// comunes a todos. `horizon` es la altura (y de la pantalla, de 440) de la silueta del paisaje,
// medida como la mediana de la fila donde empieza el dibujo en cada columna; las nubes se colocan
// justo encima. `footY` es la altura estimada del pie del paisaje (donde se reparten los charcos
// lejanos); no esta medida, se ajusta a ojo.
export interface Landscape {
  texture: string
  url: string
  horizon: number
  footY: number
  // Luces de noche de la imagen principal.
  nightLights?: NightLights
  // Desplazamiento vertical de la imagen principal (para alinear su suelo con las demas).
  y?: number
  // Capas extra de 1755x896 (la ciudad lejana por detras, el suelo por delante), cada una con su
  // velocidad (px/s del fondo), orden de dibujado y desplazamiento vertical en pantalla.
  extraLayers?: ExtraLayer[]
  // Otras imagenes que se alternan con la principal en el mismo orden, una tras otra (la principal
  // es la primera). `y` sube o baja esa imagen en pantalla para alinear su suelo con las demas.
  alternates?: Alternate[]
  // Px de pantalla que se mete la imagen siguiente por debajo de la principal, si el escenario alterna varias imagenes.
  overlap?: number
  // Si, durante una partida, solo el camino (capas a la velocidad del suelo) acelera con la partida y el fondo sigue a su ritmo.
  constantBackground?: boolean
  // Cuanto sube o baja la imagen principal cuando Lady salta, como fraccion de la altura del salto (por defecto el de las casas, 0.08).
  lift?: number
  // Ampliacion de la imagen principal en tira (1 es el alto de pantalla). Con mas de 1 `y` es la fila de pantalla de su borde superior, que queda por encima de la pantalla.
  scale?: number
  // Imagenes que van antes de la principal al empezar el ciclo (la entrada a la ciudad).
  intro?: Alternate[]
  // Si el escenario tiene aves (en el cielo y en el suelo).
  birds?: boolean
  // Si el escenario tiene aldeanos caminando por el camino.
  villagers?: boolean
}

// Luces de noche de una imagen: solo los pixeles de luz. Los recuadros de cada luz salen de ella con
// tools/fondos/ventanas.mjs (scenery/lightBoxes.ts).
export interface NightLights {
  texture: string
  url: string
}

export interface Alternate {
  texture: string
  url: string
  y: number
  // Px de pantalla que se mete la imagen siguiente por debajo de esta.
  overlap?: number
  // Ampliacion de esta imagen en tira (1 es el alto de pantalla); `y` es entonces su borde superior.
  scale?: number
  // Imagen con solo las luces encendidas de esta imagen (ventanas, faroles), que aparece de noche.
  nightLights?: NightLights
}

// Salida de un escenario: una zona de la imagen de la capa que se puede pulsar para pasar a otro escenario. Las coordenadas
// son de pantalla (de 860x440) relativas a la esquina de la imagen de la capa. `door` es adonde camina Lady.
export interface LandscapeExit {
  to: LandscapeName
  box: { x: number; y: number; width: number; height: number }
  door: { x: number; y: number }
}

export interface ExtraLayer {
  texture: string
  url: string
  speed: number
  depth: number
  y: number
  // Cuanto sube o baja la capa cuando Lady salta, como fraccion de la altura del salto (mas cerca, mas).
  lift?: number
  // Imagen con solo las luces encendidas de la imagen de la capa, que aparece de noche.
  nightLights?: NightLights
  // Si las luces van por encima de la penumbra de la noche, como las de las casas de primer plano, en vez de quedar por
  // detras con su capa (que es lo que pasa con las del castillo lejano, que se ven apagadas y lejanas a proposito).
  lightsOverNight?: boolean
  // Opacidad maxima de esas luces, si no es la de la capa (la oscuridad de la noche las apaga, y asi destacan mas).
  lightsAlpha?: number
  // Px de pantalla que se mete la imagen siguiente por debajo de la de la capa, si la capa alterna varias imagenes.
  overlap?: number
  // Ampliacion de la imagen de la capa en tira (1 es el alto de pantalla); `y` es entonces su borde superior.
  scale?: number
  // Zona pulsable de la imagen de la capa que lleva a otro escenario (un puente, una puerta).
  exit?: LandscapeExit
  // Opacidad (0 a 1): bajarla mezcla la capa con el cielo y da la bruma de lejania sin dibujarla.
  alpha?: number
  // Imagenes que van antes de la de la capa en su ciclo (la muralla de entrada antes de la ciudadela).
  intro?: Alternate[]
}

export type LandscapeName = 'minas-desierto' | 'minas-desierto-2' | 'minas-bosque' | 'minas-nevadas' | 'pradera' | 'pradera-capas' | 'pradera-aldea' | 'ciudad-capas'

// La fortaleza (muralla entre dos torres grandes): guardada y lista para usarse, pero fuera del ciclo
// de calles de la ciudad por capas por ahora. Para activarla, añadirla a `alternates` de
// 'ciudad-capas'. Su camino empieza 28 px (de 896) mas abajo que el de las primeras calles, y se
// deja 3 px mas bajo del ajuste exacto (-14) para que su base entre bajo el suelo.
export const FORTRESS_STREET: Alternate = { texture: 'city-layers-street-3', url: cityStreet3Url, y: -11 }

export const LANDSCAPES: Record<LandscapeName, Landscape> = {
  'minas-desierto': { texture: 'landscape-mines-desert', url: minesDesertUrl, horizon: 284, footY: 345 },
  'minas-desierto-2': { texture: 'landscape-mines-desert-2', url: minesDesert2Url, horizon: 193, footY: 335 },
  'minas-bosque': { texture: 'landscape-mines-forest', url: minesForestUrl, horizon: 194, footY: 335 },
  'minas-nevadas': { texture: 'landscape-mines-snow', url: minesSnowUrl, horizon: 203, footY: 335 },
  pradera: { texture: 'landscape-meadow', url: meadowUrl, horizon: 284, footY: 345 },
  // Prueba de parallax de la pradera: la plataforma de tierra es la imagen principal (velocidad del suelo,
  // sus 120 px de alto ya apoyan en el fondo de la pantalla con y 0) y detras van dos cordilleras que se
  // alternan en bucle, lentas. Las cordilleras se suben 20 px (y -20) y su pradera verde acaba en la fila
  // 332 de 440, lejos de la tierra (empieza en la 381): el hueco de unos 50 px es para el rio. Sus bordes estan fundidos
  // 120 px (72 de pantalla) y se solapan esos 72 px. Los arbustos van entre el rio y la tierra.
  'pradera-capas': {
    texture: 'meadow-layers-ground',
    url: meadowGroundUrl,
    y: 0,
    constantBackground: true,
    // Sin parallax vertical al saltar: el rio no lo lleva y, con el resto subiendo, el puente y los arbustos se despegaban del camino.
    lift: 0,
    horizon: 191,
    footY: 345,
    extraLayers: [
      // Rio generado por codigo (tools/fondos/generar-rio.mjs, semilla 7, guardado para reutilizar en assets/agua/rio-pradera.png): agua con degradado, sombra bajo la orilla lejana, rayas
      // de corriente y destellos, en las filas 332 a 391 de 440 (ocupa el hueco entre las montanas y la tierra, que lo tapa por
      // debajo). Encadena por los lados. Va mas despacio que la tierra (50 frente a 120) para que parezca que corre.
      { texture: 'meadow-layers-river', url: meadowRiverUrl, speed: 50, depth: 0.9, y: 0 },
      // Postes con faroles en la orilla lejana, al pie del rio (donde estuvieron los arboles): el poste de dos faroles y el forjado,
      // apagados (de la hoja de faroles apagados) y reducidos a 0.38 (unos 70 px de alto) en un lienzo de 1755x896, con la base en la fila 680 (334 de 440) para que el rio, que
      // empieza en la 332, tape 2 px del pie. Salen de 2 en 2 (los dos del lienzo, que se repite cada pantalla). Van por delante de la
      // aldea (0.85) y por detras del rio (0.9), a la misma velocidad que la aldea (40) y con su mismo parallax
      // vertical al saltar (0.05), para que vayan pegados al fondo y no se desplacen sobre el. Los cristales de los faroles se
      // encienden de noche con postes-luces.png (solo los 3 cristales, sacados de la hoja encendida).
      {
        texture: 'meadow-layers-posts',
        url: meadowPostsUrl,
        speed: 40,
        depth: 0.87,
        y: 0,
        // Las luces solo se colocan en las capas que van como tira; con `intro` vacio esta lo es (una sola imagen de 860 px).
        intro: [],
        lightsOverNight: true,
        nightLights: { texture: 'meadow-layers-posts-lights', url: meadowPostsLightsUrl },
      },
      // Puente de madera que cruza el rio (simula que se puede cruzar): el primero de la hoja de puentes, visto de frente, reducido
      // a 0.6 de ancho y estirado a 0.7 de alto (unos 150 px de ancho y 96 de alto en pantalla) con su pie en la fila 782 de 896 (384
      // de 440), 3 px dentro de la tierra, y su tablero cruzando la banda del rio (332 a 381) hasta la orilla lejana, a la altura
      // del poblado. Va con la tierra (velocidad 120) por delante del rio, de la tierra (1) y de los arbustos (1.05), para que un
      // arbusto no lo tape. Para que salga de vez en cuando y no en cada pantalla, el ciclo
      // de la capa son 3 imagenes vacias y el puente (4 x 860 px: uno cada unos 29 s).
      {
        texture: 'meadow-layers-bridge',
        url: meadowBridgeUrl,
        speed: 120,
        depth: 1.06,
        y: 0,
        // Al pulsar el puente (su caja en pantalla) Lady camina hacia su extremo lejano y se pasa a la aldea.
        exit: { to: 'pradera-aldea', box: { x: 355, y: 290, width: 151, height: 94 }, door: { x: 431, y: 330 } },
        intro: [
          { texture: 'meadow-layers-empty', url: meadowEmptyUrl, y: 0 },
          { texture: 'meadow-layers-empty', url: meadowEmptyUrl, y: 0 },
          { texture: 'meadow-layers-empty', url: meadowEmptyUrl, y: 0 },
        ],
      },
      // Arbustos plantados sobre el camino: por delante de la tierra (profundidad 1.05, la tierra es 1) y por detras de Lady
      // (10), a la misma velocidad que la tierra para que no resbalen. 3 de la hoja de arboles y arbustos, a su tamano original (uno con flor blanca, uno verde y uno
      // con flor rosa, en sprites/arbustos/), repartidos en un lienzo de 1755x896: al repetirse cada pantalla se ven 3 a la vez. Su
      // base esta en la fila 788 de 896 (387 de 440) y la tierra empieza en la 381: con y 0 el pie entra unos 6 px en el camino.
      { texture: 'meadow-layers-bushes', url: meadowBushesUrl, speed: 120, depth: 1.05, y: 0 },
      // Aldea con molinos en la falda de las montanas: su base (fila 565 de 732, 340 de 440) se sube 8 px para que
      // acabe en la 332, donde empieza el rio, que la tapa por debajo. Le sigue la granja con molino (su base, fila 559,
      // se sube 4 px para acabar tambien en la 332): el ciclo es aldea, granja, vinedo con cabana (su base, fila 557, se sube 3 px
      // para acabar tambien en la 332) y vuelta a la aldea. Van como tira, sin
      // estirarse, con los bordes fundidos 72 px de pantalla.
      {
        texture: 'meadow-layers-vineyard',
        url: meadowVineyardUrl,
        speed: 40,
        depth: 0.85,
        y: -3,
        overlap: 72,
        intro: [
          { texture: 'meadow-layers-village', url: meadowVillageUrl, y: -8, overlap: 72 },
          { texture: 'meadow-layers-farm', url: meadowFarmUrl, y: -4, overlap: 72 },
        ],
      },
      {
        texture: 'meadow-layers-snowy',
        url: meadowSnowyUrl,
        speed: 12,
        depth: 0.8,
        alpha: 0.85,
        y: -20,
        overlap: 72,
        intro: [{ texture: 'meadow-layers-range', url: meadowRangeUrl, y: -20, overlap: 72 }],
      },
    ],
  },
  // Al otro lado del puente: la aldea, la granja y el vinedo pasan a ser el plano principal (velocidad del suelo, en tira) y las
  // montañas van lejanas: velocidad 8, reducidas a 0.85 (y 50 para que su falda siga en la fila 332), algo mas difuminadas (alpha 0.8). Las imagenes se amplian 1.5 (las casas pasan de 40 a 60 px junto a los 100 de Lady)
  // y su base (filas 340, 336 y 335 de 440, por 1.5) se coloca en 384, 3 px dentro de la tierra, que va por delante (1.1). Los bordes
  // fundidos (72 px) miden 108 ya ampliados.
  'pradera-aldea': {
    texture: 'meadow-layers-village',
    url: meadowVillageUrl,
    y: -126,
    overlap: 108,
    scale: 1.5,
    horizon: 221,
    footY: 345,
    alternates: [
      { texture: 'meadow-layers-farm', url: meadowFarmUrl, y: -120, overlap: 108, scale: 1.5 },
      { texture: 'meadow-layers-vineyard', url: meadowVineyardUrl, y: -119, overlap: 108, scale: 1.5 },
    ],
    extraLayers: [
      {
        texture: 'meadow-layers-snowy',
        url: meadowSnowyUrl,
        speed: 8,
        depth: 0.8,
        lift: 0.02,
        alpha: 0.8,
        y: 50,
        overlap: 61,
        scale: 0.85,
        intro: [{ texture: 'meadow-layers-range', url: meadowRangeUrl, y: 50, overlap: 61, scale: 0.85 }],
      },
      { texture: 'meadow-layers-ground', url: meadowGroundUrl, speed: 120, depth: 1.1, y: 0, lift: 0.08 },
    ],
  },
  // Prueba de parallax con tres capas: la ciudad lejana (lenta), las casas y el suelo, que va por
  // delante de las casas y se baja 42 px para que su hierba tape la base de los edificios.
  'ciudad-capas': {
    texture: 'city-layers-street',
    url: cityStreetUrl,
    // Callejon con casas de piedra: su camino empieza 39 px (de 896) mas arriba; ajuste exacto mas 3 px.
    y: 22,
    nightLights: { texture: 'city-layers-street-lights', url: cityStreetLightsUrl },
    horizon: 170,
    footY: 345,
    birds: true,
    villagers: true,
    intro: [
      // Afueras con casitas: su camino empieza 57 px (de 896) mas abajo; se sube 3 px menos del ajuste exacto (-28).
      {
        texture: 'city-layers-outskirts',
        url: cityOutskirtsUrl,
        y: -25,
        nightLights: {
          texture: 'city-layers-outskirts-lights',
          url: cityOutskirtsLightsUrl,
        },
      },
      // Taller: sus edificios apoyan unos 8 px (de 896) mas abajo que los de la primera calle.
      {
        texture: 'city-layers-workshop',
        url: cityWorkshopUrl,
        y: -1,
        nightLights: {
          texture: 'city-layers-workshop-lights',
          url: cityWorkshopLightsUrl,
        },
      },
      // Mercado y plaza con fuente: sus casas apoyan unos 76 y 41 px (de 896) mas abajo; ajuste exacto menos 3 px para que la base entre bajo el suelo.
      {
        texture: 'city-layers-market',
        url: cityMarketUrl,
        y: -34,
        nightLights: {
          texture: 'city-layers-market-lights',
          url: cityMarketLightsUrl,
        },
      },
      {
        texture: 'city-layers-plaza',
        url: cityPlazaUrl,
        y: -17,
        nightLights: { texture: 'city-layers-plaza-lights', url: cityPlazaLightsUrl },
      },
    ],
    alternates: [
      // Sus edificios acaban 59 px (de 896) mas abajo que los demas: se sube para que apoyen igual. Se
      // queda 3 px por debajo del ajuste exacto (-29) para que su base entre bajo el suelo y no deje
      // una rendija por la que se vea el horizonte.
      {
        texture: 'city-layers-street-2',
        url: cityStreet2Url,
        y: -26,
        nightLights: { texture: 'city-layers-street-2-lights', url: cityStreet2LightsUrl },
      },
    ],
    extraLayers: [
      // La ciudadela del reino, muy al fondo: lenta (a un sexto de la velocidad del suelo) y bastante
      // mezclada con el cielo para que se note lejana.
      // Antes de la ciudadela va la muralla de entrada: su base (fila 823 de 896) se sube 92 px para que apoye en la misma linea.
      {
        texture: 'city-layers-far',
        url: cityFarUrl,
        speed: 20,
        depth: 0.8,
        lift: 0.03,
        nightLights: {
          texture: 'city-layers-far-lights',
          url: cityFarLightsUrl,
        },
        // Su base (fila 636) queda en la 312 y el suelo empieza en la 317: entre las dos se ve una franja azul de cielo.
        y: 0,
        alpha: 0.45,
        lightsAlpha: 0.8,
        intro: [
          {
            texture: 'city-layers-wall',
            url: cityWallUrl,
            y: -92,
            nightLights: {
              texture: 'city-layers-wall-lights',
              url: cityWallLightsUrl,
            },
          },
        ],
      },
      { texture: 'city-layers-ground', url: cityGroundUrl, speed: 120, depth: 1.1, y: 42, lift: 0.08 },
    ],
  },
}

// Carga el cielo, las nubes y el paisaje indicado. Phaser no repite una textura ya cargada.
export function loadLayeredAssets(scene: Phaser.Scene, landscape: LandscapeName): void {
  scene.load.image(SKY_TEXTURE, skyUrl)
  scene.load.image(CLOUDS_TEXTURE, cloudsUrl)
  const { texture, url } = LANDSCAPES[landscape]
  scene.load.image(texture, url)
  const mainLights = LANDSCAPES[landscape].nightLights
  if (mainLights) scene.load.image(mainLights.texture, mainLights.url)
  LANDSCAPES[landscape].intro?.forEach((item) => {
    scene.load.image(item.texture, item.url)
    if (item.nightLights) {
      scene.load.image(item.nightLights.texture, item.nightLights.url)
    }
  })
  LANDSCAPES[landscape].alternates?.forEach((alternate) => {
    scene.load.image(alternate.texture, alternate.url)
    if (alternate.nightLights) scene.load.image(alternate.nightLights.texture, alternate.nightLights.url)
  })
  LANDSCAPES[landscape].extraLayers?.forEach((extra) => {
    scene.load.image(extra.texture, extra.url)
    if (extra.nightLights) {
      scene.load.image(extra.nightLights.texture, extra.nightLights.url)
    }
    extra.intro?.forEach((item) => {
      scene.load.image(item.texture, item.url)
      if (item.nightLights) {
      scene.load.image(item.nightLights.texture, item.nightLights.url)
    }
    })
  })
  if (LANDSCAPES[landscape].birds) loadBirdAssets(scene)
  if (LANDSCAPES[landscape].villagers) loadVillagerAssets(scene)
}
