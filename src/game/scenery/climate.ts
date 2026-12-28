import Phaser from 'phaser'
import {
  createFog,
  createDapples,
  createLightRays,
  createSunGlow,
  createColorGrade,
  createVignette,
  createParticleField,
  createGradientOverlay,
  createRipples,
  createLightning,
  createStars,
  createMoon,
  createPuddles,
  rgb,
  type Effect,
  type LightningEffect,
  type Rgb,
} from '../effects/index'
import { createEffect } from '../effects/createEffect'
import {
  TIMES,
  WEATHERS,
  DEFAULT_TIME,
  DEFAULT_WEATHER,
  FADE_SECONDS,
  FADE_BY_EFFECT,
  DAWN_SECONDS,
  CLIMATE_EFFECT_NAMES,
  CITY_EFFECT_NAMES,
  type ClimateEffectName,
  type CityEffectName,
  type EffectName,
  type TimeName,
  type WeatherName,
} from './ambiences'

const WIDTH = 860
const HEIGHT = 440

// Orden de dibujado de los efectos de clima. Lady va en 10.
const DEPTH = {
  SUN_GLOW: 3,
  RAYS: 4,
  FOG_FAR: 5,
  DAPPLES: 6,
  SPLASHES: 7,
  FOG_NEAR: 8,
  DARKNESS: 20,
  GLINTS: 21,
  LEAVES_NEAR: 22,
  RAIN: 22,
  BOLT: 23,
  FLASH: 24,
  GRADE: 25,
  VIGNETTE: 30,
  DAWN_GLOW: 3,
  DAWN_DARK: 20,
  DUSK_SKY: 0.3,
  NIGHT_SKY: 21,
  PUDDLES: 1.3,
  SNOW_VEIL: 1.15,
  SNOW_FAR: 5,
  SNOW_NEAR: 22,
}

// Tormenta: el cielo y las nubes se oscurecen con un tinte que se multiplica con su color
// (0xffffff las deja como estan). El relampago las acerca a su color normal.
const SKY_STORM_TINT: Rgb = [92, 104, 132]
const CLOUDS_STORM_TINT: Rgb = [74, 84, 108]
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k

// Atardecer: tinte salmon sobre las nubes (casi blancas, lo cogen bien) y muy leve sobre el cielo.
// Es un multiplicador por canal (255 = sin cambio).
const DUSK_CLOUDS_TINT: Rgb = [255, 168, 148]
const DUSK_SKY_TINT: Rgb = [255, 226, 214]
const WHITE: Rgb = [255, 255, 255]
const toTint = ([r, g, b]: Rgb, storm: number, flash: number, warm: Rgb = WHITE): number => {
  const mix = (c: number, i: number): number => (lerp(lerp(255, c, storm), 255, flash) * warm[i]) / 255
  return Phaser.Display.Color.GetColor(mix(r, 0), mix(g, 1), mix(b, 2))
}

// Amanecer: progreso p (0 a 1) y cuanto de su intensidad muestra cada efecto de la HORA en ese
// momento (el clima no se ve afectado). Primero se levanta la penumbra, despues entra el
// resplandor y el grade y al final los rayos; la niebla se desvanece cuando salen los rayos. La
// franja calida del horizonte sube y baja a mitad del amanecer.
const clamp01 = (n: number): number => Math.min(1, Math.max(0, n))
const ramp = (p: number, from: number, to: number): number => {
  const k = clamp01((p - from) / (to - from))
  return k * k * (3 - 2 * k)
}
const DAWN_GATE: Partial<Record<EffectName, (progress: number) => number>> = {
  sunGlow: (p) => ramp(p, 0.35, 0.9),
  grade: (p) => ramp(p, 0.3, 0.9),
  rays: (p) => ramp(p, 0.5, 1),
  dapples: (p) => ramp(p, 0.5, 1),
  fogHigh: (p) => 1 - ramp(p, 0.5, 0.95),
  fogLow: (p) => 1 - ramp(p, 0.55, 1),
  dawnDark: (p) => 1 - ramp(p, 0, 0.8),
  dawnGlow: (p) => Math.sin(Math.PI * p),
}

// Luces de la ciudad en el amanecer: encendidas durante todo el amanecer y, al terminar, se
// apagan poco a poco (LIGHTS_OFF_SECONDS), cada ventana en su momento. Solo vale en la hora
// del amanecer; en las demas horas no se aplica.
const DAWN_LIGHTS: EffectName[] = ['windowLights', 'lanterns']
const LIGHTS_OFF_SECONDS = 8

// Empuje de la lluvia: al ir mas rapido que la velocidad normal, el aire pasa por delante y las gotas se
// inclinan hacia atras. Por cada unidad de velocidad del mundo sobre 1, las gotas ganan RAIN_PUSH px/s
// hacia la izquierda (el avance del suelo a velocidad 1). El empuje sigue a la velocidad con un
// suavizado de WIND_SMOOTH_SECONDS para que no haya saltos cuando cambia de tramo.
const RAIN_PUSH = 120
const WIND_SMOOTH_SECONDS = 0.6

// Efectos que crea el clima, por nombre. Los de la ciudad (extraFx) solo estan en ese escenario.
export type ClimateFx = Record<Exclude<ClimateEffectName, 'lightning'>, Effect> & {
  lightning: LightningEffect
} & Partial<Record<CityEffectName, Effect>>

export interface ClimateOptions {
  backgroundSpeed: number
  horizon: number
  boltEndY?: number
  skySpeed?: number
  footY?: number
  skyImages: Phaser.GameObjects.Image[]
  cloudsImages: Phaser.GameObjects.Image[]
  extraFx?: Partial<Record<CityEffectName, Effect>>
  vignette?: { color: Rgb; intensity: number }
}

export interface Climate {
  readonly fx: ClimateFx
  fade(delta: number): void
  update(t: number, scroll: number): void
  // Velocidad del mundo como multiplicador (1 = normal): empuja la lluvia.
  setWorldSpeed(multiplier: number): void
  setTime(name: TimeName): void
  setWeather(name: WeatherName): void
  destroy(): void
}

// Clima de un escenario por capas: combina una HORA (amanecer, mediodia) y un CLIMA (despejado,
// lluvioso) definidos en ambiences.js, con un fundido entre cambios. Cada escenario solo aporta
// lo que depende de su dibujo:
//   backgroundSpeed  velocidad del suelo (px/s), para las sombras de hojas
//   horizon          altura de la silueta del paisaje: alli se centra la franja calida del amanecer
//   boltEndY         donde termina el rayo (por defecto, horizon)
//   footY            altura (y) del pie del paisaje, donde se reparten los charcos lejanos; los del
//                    camino de Lady van fijos hacia y=408
//   skySpeed         px/s a los que se desplaza el cielo: las estrellas y la luna van con el
//   skyImages, cloudsImages  imagenes del cielo y de las nubes (se tintan en la tormenta)
//   extraFx          efectos propios del escenario (se suman a los del clima y siguen sus ambientes)
//   vignette         { color, intensity } de la vineta
// Devuelve { fx, update(t), fade(delta), setAmbience(name), destroy() }.
export function createClimate(
  scene: Phaser.Scene,
  {
    backgroundSpeed,
    horizon,
    boltEndY = horizon,
    skySpeed = 12,
    footY = 360,
    skyImages,
    cloudsImages,
    extraFx = {},
    vignette = { color: [10, 12, 20], intensity: 0.6 },
  }: ClimateOptions,
): Climate {
  const h = horizon / HEIGHT
  let worldSpeed = 1
  let pushSpeed = 1
  const rainWind = () => -Math.max(0, pushSpeed - 1) * RAIN_PUSH
  const fx: ClimateFx = {
    ...extraFx,
    sunGlow: createSunGlow(scene, {
      x: 50, y: 20, width: 900, height: 700,
      color: rgb(255, 232, 170), opacity: 0.3, depth: DEPTH.SUN_GLOW,
    }),
    grade: createColorGrade(scene, {
      color: rgb(255, 226, 170), opacity: 0.14, depth: DEPTH.GRADE,
    }),
    rays: createLightRays(scene, {
      seed: 5, count: 12, origin: { x: -160, y: -140 }, angle: -0.95, spread: 0.8, length: 1300,
      color: rgb(255, 236, 180), opacity: 0.1, depth: DEPTH.RAYS,
    }),
    // Mediodia: sol alto y centrado, luz blanca y haces casi verticales.
    sunGlowNoon: createSunGlow(scene, {
      x: 430, y: -10, width: 1000, height: 560,
      color: rgb(255, 250, 230), opacity: 0.26, depth: DEPTH.SUN_GLOW,
    }),
    gradeNoon: createColorGrade(scene, {
      color: rgb(255, 248, 230), opacity: 0.05, depth: DEPTH.GRADE,
    }),
    raysNoon: createLightRays(scene, {
      seed: 8, count: 9, origin: { x: 430, y: -200 }, angle: 0, spread: 0.9, length: 800,
      color: rgb(255, 250, 228), opacity: 0.09, depth: DEPTH.RAYS,
    }),
    fogHigh: createFog(scene, {
      seed: 2, count: 9, y: 235, height: 80, radius: 170,
      color: rgb(235, 245, 235), opacity: 0.16, speed: -70, depth: DEPTH.FOG_FAR,
    }),
    fogLow: createFog(scene, {
      seed: 1, count: 14, y: 318, height: 70, radius: 200,
      color: rgb(225, 238, 226), opacity: 0.26, speed: -105, depth: DEPTH.FOG_NEAR,
    }),
    // Atardecer: sol bajo a la derecha, haces de luz casi horizontales hacia la izquierda, grade
    // anaranjado y un degradado rojizo sobre el cielo (entre el cielo y las nubes, sin tapar el
    // paisaje). El tinte de las nubes lo aplica applyStorm con el nivel de `duskTint`.
    sunGlowDusk: createSunGlow(scene, {
      x: 830, y: 250, width: 700, height: 520,
      color: rgb(255, 140, 70), opacity: 0.32, depth: DEPTH.SUN_GLOW,
    }),
    raysDusk: createLightRays(scene, {
      seed: 6, count: 10, origin: { x: 1000, y: 240 }, angle: 1.3, spread: 0.9, length: 1300,
      color: rgb(255, 170, 100), opacity: 0.1, depth: DEPTH.RAYS,
    }),
    gradeDusk: createColorGrade(scene, {
      color: rgb(255, 170, 110), opacity: 0.14, depth: DEPTH.GRADE,
    }),
    duskSky: createGradientOverlay(scene, {
      stops: [
        { at: 0, color: [200, 70, 80], alpha: 0.25 },
        { at: h, color: [255, 120, 60], alpha: 0.55 },
        { at: 1, color: [255, 120, 60], alpha: 0.55 },
      ],
      depth: DEPTH.DUSK_SKY,
    }),
    duskTint: createEffect({ objects: [], draw() {} }),
    // Anochecer: penumbra azul oscuro sobre la escena, grade frio, estrellas que titilan y luna.
    // Las estrellas y la luna van por encima de la penumbra para no apagarse, y solo ocupan la
    // parte del cielo que queda por encima de la silueta del paisaje (asi no hay que taparlas).
    nightDark: createGradientOverlay(scene, {
      blend: 'multiply',
      stops: [
        { at: 0, color: [62, 78, 138], alpha: 1 },
        { at: 1, color: [88, 100, 148], alpha: 1 },
      ],
      depth: DEPTH.DAWN_DARK,
    }),
    gradeNight: createColorGrade(scene, {
      color: rgb(80, 110, 200), opacity: 0.1, depth: DEPTH.GRADE,
    }),
    stars: createStars(scene, {
      seed: 21, count: 80, area: { x: 0, y: 6, width: WIDTH, height: Math.max(60, horizon - 70) },
      size: [0.6, 1.5], twinkle: 0.7, opacity: 0.95, speed: skySpeed, loopWidth: WIDTH,
      depth: DEPTH.NIGHT_SKY,
    }),
    moon: createMoon(scene, {
      x: 620, y: 70, radius: 20, speed: skySpeed, loopWidth: WIDTH, depth: DEPTH.NIGHT_SKY,
    }),
    // Charcos de lluvia: unos grandes en el camino por donde corre Lady y otros mas pequeños al pie
    // de los edificios o montañas. Van por encima del paisaje y por debajo de Lady.
    puddles: createPuddles(scene, {
      seed: 31, speed: backgroundSpeed, loopWidth: WIDTH, depth: DEPTH.PUDDLES,
      zones: [
        { y: 408, height: 26, count: 7, width: [70, 150], squash: 0.2 },
        { y: footY, height: 20, count: 7, width: [30, 70], squash: 0.2 },
      ],
    }),
    // Nieve: copos lejanos (pequeños y lentos, por detras de Lady) y cercanos (grandes y mas
    // rapidos, por delante), con un poco de viento hacia la izquierda.
    snowFar: createParticleField(scene, {
      seed: 41, count: 140, lifetime: 11, area: { x: -100, y: -30, width: WIDTH + 200, height: 40 },
      vx: [-22, -6], vy: [30, 52], sway: { amplitude: 16, frequency: 0.6 },
      size: [1.1, 2], colors: [rgb(238, 245, 255)], shape: 'glint', flicker: 0,
      opacity: 0.85, depth: DEPTH.SNOW_FAR,
    }),
    snowNear: createParticleField(scene, {
      seed: 42, count: 45, lifetime: 5.5, area: { x: -100, y: -30, width: WIDTH + 200, height: 40 },
      vx: [-45, -18], vy: [70, 105], sway: { amplitude: 24, frequency: 0.8 },
      size: [2.4, 3.8], colors: [rgb(248, 251, 255)], shape: 'glint', flicker: 0,
      opacity: 0.9, depth: DEPTH.SNOW_NEAR,
    }),
    // Nieve en el suelo: manchas blancas azuladas en el camino y al pie del paisaje, igual que los
    // charcos pero sin anillos. Se van formando despacio (ver FADE_BY_EFFECT).
    snowGround: createPuddles(scene, {
      seed: 43, speed: backgroundSpeed, loopWidth: WIDTH, depth: DEPTH.PUDDLES,
      color: rgb(234, 242, 255), opacity: 0.75, sheenColor: rgb(255, 255, 255), sheenOpacity: 0.3,
      rippleOpacity: 0,
      zones: [
        { y: 408, height: 26, count: 10, width: [90, 200], squash: 0.22 },
        { y: footY, height: 20, count: 10, width: [40, 90], squash: 0.22 },
      ],
    }),
    // Velo de nieve: blanqueado suave sobre el paisaje (no sobre el cielo) que sube con el tiempo.
    snowVeil: createGradientOverlay(scene, {
      stops: [
        { at: 0, color: [225, 236, 255], alpha: 0 },
        { at: Math.max(0.01, h - 0.04), color: [225, 236, 255], alpha: 0 },
        { at: Math.min(0.98, h + 0.06), color: [225, 236, 255], alpha: 0.28 },
        { at: 1, color: [225, 236, 255], alpha: 0.28 },
      ],
      depth: DEPTH.SNOW_VEIL,
    }),
    // Niebla espesa: manchas grandes y densas que cubren el cielo y llegan hasta media altura, sin
    // bajar al camino. Se colocan respecto a la silueta del paisaje (`horizon`) y no a una altura
    // fija, para que sigan pegadas a las montanas sean altas o bajas (la media tiene un tope).
    fogThickSky: createFog(scene, {
      seed: 11, count: 16, y: horizon - 90, height: 120, radius: 240,
      color: rgb(226, 231, 236), opacity: 0.5, speed: -40, depth: DEPTH.FOG_FAR,
    }),
    fogThickMid: createFog(scene, {
      seed: 12, count: 12, y: Math.min(horizon + 10, 230), height: 60, radius: 210,
      color: rgb(222, 228, 234), opacity: 0.38, speed: -60, depth: DEPTH.FOG_FAR,
    }),
    dapples: createDapples(scene, {
      seed: 3, count: 12, y: 305, height: 100, radius: 90,
      color: rgb(6, 24, 10), opacity: 0.2, speed: backgroundSpeed, depth: DEPTH.DAPPLES,
    }),
    glints: createParticleField(scene, {
      seed: 1, count: 40, lifetime: 7, area: { x: 0, y: 80, width: WIDTH + 200, height: 300 },
      vx: [-150, -70], vy: [-14, 3], sway: { amplitude: 10, frequency: 0.3 },
      size: [0.8, 1.8], colors: [rgb(255, 242, 184), rgb(255, 226, 138)], shape: 'glint',
      flicker: 0.7, opacity: 0.9, additive: true, depth: DEPTH.GLINTS,
    }),
    leavesFar: createParticleField(scene, {
      seed: 2, count: 12, lifetime: 8, area: { x: 200, y: -20, width: 800, height: 200 },
      vx: [-150, -100], vy: [18, 45], sway: { amplitude: 26, frequency: 0.45 },
      size: [2.2, 3.6], colors: [rgb(217, 169, 60), rgb(155, 184, 58), rgb(201, 122, 44), rgb(111, 154, 42)],
      shape: 'leaf', spin: 2.4, opacity: 0.8, depth: DEPTH.FOG_FAR,
    }),
    leavesNear: createParticleField(scene, {
      seed: 3, count: 6, lifetime: 6, area: { x: 400, y: -30, width: 700, height: 180 },
      vx: [-280, -200], vy: [30, 70], sway: { amplitude: 34, frequency: 0.5 },
      size: [5, 7.5], colors: [rgb(217, 169, 60), rgb(155, 184, 58), rgb(201, 122, 44)],
      shape: 'leaf', spin: 3, opacity: 0.95, depth: DEPTH.LEAVES_NEAR,
    }),
    vignette: createVignette(scene, { color: vignette.color, intensity: vignette.intensity, depth: DEPTH.VIGNETTE }),
    // Amanecer: penumbra azulada que cubre la escena y franja calida en el horizonte.
    dawnDark: createGradientOverlay(scene, {
      blend: 'multiply',
      stops: [
        { at: 0, color: [88, 98, 148], alpha: 1 },
        { at: 1, color: [125, 132, 170], alpha: 1 },
      ],
      depth: DEPTH.DAWN_DARK,
    }),
    dawnGlow: createGradientOverlay(scene, {
      stops: [
        { at: 0, color: [255, 150, 90], alpha: 0 },
        { at: Math.max(0.01, h - 0.3), color: [255, 150, 90], alpha: 0 },
        { at: h, color: [255, 160, 90], alpha: 0.45 },
        { at: Math.min(0.99, h + 0.1), color: [255, 130, 70], alpha: 0.12 },
        { at: 1, color: [255, 130, 70], alpha: 0 },
      ],
      depth: DEPTH.DAWN_GLOW,
    }),
    splashes: createRipples(scene, {
      seed: 3, count: 30, area: { x: 0, y: 360, width: WIDTH, height: 56 },
      lifetime: 0.8, maxRadius: 18, color: rgb(207, 224, 255), opacity: 0.4, depth: DEPTH.SPLASHES,
    }),
    darkness: createGradientOverlay(scene, {
      blend: 'multiply',
      stops: [
        { at: 0, color: [185, 192, 212], alpha: 1 },
        { at: 1, color: [185, 192, 212], alpha: 1 },
      ],
      depth: DEPTH.DARKNESS,
    }),
    lightning: createLightning(scene, {
      seed: 9, interval: 9, firstAt: 2.2, jitter: 3, flashOpacity: 0.28,
      boltEndY, depth: DEPTH.FLASH,
    }),
    rainFar: createParticleField(scene, {
      seed: 1, count: 120, lifetime: 0.65, area: { x: -150, y: -90, width: WIDTH + 300, height: 120 },
      vx: [-190, -140], vy: [650, 850], size: [0.9, 1.5], colors: [rgb(190, 210, 240)],
      shape: 'streak', opacity: 0.32, depth: DEPTH.RAIN, wind: rainWind,
    }),
    rainNear: createParticleField(scene, {
      seed: 2, count: 40, lifetime: 0.45, area: { x: -150, y: -90, width: WIDTH + 300, height: 120 },
      vx: [-300, -230], vy: [1100, 1350], size: [1.6, 2.4], colors: [rgb(214, 228, 255)],
      shape: 'streak', opacity: 0.4, depth: DEPTH.RAIN, wind: rainWind,
    }),
  }

  // Efectos presentes en este escenario, con su nombre (los de la ciudad solo si el escenario los aporta).
  const entries: [EffectName, Effect][] = []
  const names: EffectName[] = [...CITY_EFFECT_NAMES, ...CLIMATE_EFFECT_NAMES]
  names.forEach((name) => {
    const effect = fx[name]
    if (effect) entries.push([name, effect])
  })

  // `levels` guarda la intensidad actual de cada efecto y `storm` cuanto se oscurece el cielo;
  // setTime y setWeather cambian el objetivo y fade() los acerca poco a poco.
  let time: TimeName = DEFAULT_TIME
  let weather: WeatherName = DEFAULT_WEATHER
  // Tiempo de amanecer transcurrido. Solo avanza mientras la hora es el amanecer; al salir queda
  // congelado, para que lo que el amanecer estaba mostrando (por ejemplo, la penumbra ya
  // levantada) no reaparezca de golpe al cambiar de hora. Empieza completo (amanecer ya hecho).
  let dawnTime = DAWN_SECONDS
  let storm = 0
  // `timeLevels` y `weatherLevels` son lo que pide cada eje (con fundido); `levels` es lo que se
  // muestra: lo de la hora, con el amanecer aplicado, o lo del clima, el que sea mayor.
  const levels = new Map<EffectName, number>()
  const timeLevels = new Map<EffectName, number>()
  const weatherLevels = new Map<EffectName, number>()
  const applied = new Map<EffectName, number>()
  const levelOf = (map: Map<EffectName, number>, name: EffectName): number => map.get(name) ?? 0

  const fade = (delta: number) => {
    const T = TIMES[time]
    const W = WEATHERS[weather]
    if (T.dawn && Number.isFinite(delta)) dawnTime += delta / 1000
    pushSpeed += (worldSpeed - pushSpeed) * Math.min(1, delta / 1000 / WIND_SMOOTH_SECONDS)
    const dawn = clamp01(dawnTime / DAWN_SECONDS)
    const lightsOut = T.dawn ? 1 - ramp(dawnTime - DAWN_SECONDS, 0, LIGHTS_OFF_SECONDS) : 1
    const approach = (current: number, goal: number, seconds: number): number => {
      const diff = goal - current
      const step = delta / 1000 / seconds
      return current + (Math.abs(diff) <= step ? diff : Math.sign(diff) * step)
    }
    const secondsFor = (name: EffectName, diff: number): number => {
      const custom = FADE_BY_EFFECT[name]
      return (typeof custom === 'object' ? (diff > 0 ? custom.up : custom.down) : custom) ?? FADE_SECONDS
    }
    const approachEffect = (map: Map<EffectName, number>, name: EffectName, goal: number) => {
      const current = levelOf(map, name)
      map.set(name, approach(current, goal, secondsFor(name, goal - current)))
    }
    storm = approach(storm, W.storm, FADE_SECONDS)
    entries.forEach(([name, effect]) => {
      // La hora pone su intensidad, atenuada por el clima; el clima pone la suya. Gana la mayor.
      approachEffect(timeLevels, name, (T.fx[name] ?? 0) * (W.dim?.[name] ?? 1))
      approachEffect(weatherLevels, name, W.fx[name] ?? 0)
      const gateFn = DAWN_GATE[name]
      const gate = gateFn ? gateFn(dawn) : DAWN_LIGHTS.includes(name) ? lightsOut : 1
      const shown = Math.max(levelOf(timeLevels, name) * gate, levelOf(weatherLevels, name))
      levels.set(name, shown)
      if (applied.get(name) === shown) return
      applied.set(name, shown)
      effect.setIntensity(shown)
      effect.setEnabled(shown > 0.001)
    })
  }
  fade(Infinity)

  // Tinte del cielo y de las nubes y oscuridad general: el relampago los aclara un momento.
  const applyStorm = () => {
    const flash = fx.lightning.enabled ? fx.lightning.level : 0
    const dusk = fx.duskTint.intensity
    const warm = ([r, g, b]: Rgb): Rgb => [lerp(255, r, dusk), lerp(255, g, dusk), lerp(255, b, dusk)]
    const sky = toTint(SKY_STORM_TINT, storm, flash * 0.6, warm(DUSK_SKY_TINT))
    const clouds = toTint(CLOUDS_STORM_TINT, storm, flash * 0.6, warm(DUSK_CLOUDS_TINT))
    skyImages.forEach((image) => image.setTint(sky))
    cloudsImages.forEach((image) => image.setTint(clouds))
    fx.darkness.setIntensity(levelOf(levels, 'darkness') * (1 - 0.5 * flash))
  }

  return {
    fx,
    fade,
    update(t, scroll) {
      applyStorm()
      entries.forEach(([, effect]) => effect.update(t, scroll))
    },
    setWorldSpeed(multiplier: number) {
      worldSpeed = multiplier
    },
    setTime(name: TimeName) {
      if (!TIMES[name]) return
      if (TIMES[name].dawn) dawnTime = 0
      time = name
    },
    setWeather(name: WeatherName) {
      if (WEATHERS[name]) weather = name
    },
    destroy() {
      entries.forEach(([, effect]) => effect.destroy())
    },
  }
}
