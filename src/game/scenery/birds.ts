import Phaser from 'phaser'
import {
  BIRD_ANIMATIONS,
  BIRD_COLUMNS,
  BIRD_SPECIES,
  BIRD_SPECIES_NAMES,
  birdAnimationKey,
  type BirdSpecies,
} from '../loaders/birdAssets'
import type { TimeName, WeatherName } from './ambiences'

const SCREEN_WIDTH = 860
const OFFSCREEN = 70

// Aves del cielo (lejanas, pequeñas, por detras de las casas) y aves del suelo (cerca del camino,
// por delante del suelo). Las del suelo se mueven con el, y salen volando al acercarse a Lady.
const SKY_SCALE = 0.38
const GROUND_SCALE = 0.5
const SKY_DEPTH = 0.9
const GROUND_DEPTH = 1.2
// px/s del suelo a velocidad 1 (la del fondo) y lo poco que arrastra el mundo a las aves del cielo.
const WORLD_SPEED = 120
const SKY_DRIFT = 22
// Las aves del suelo se asustan al llegar a esta x (Lady corre en la x 190).
const SCARE_X = 330
const WALK_SPEED = 12
const GROUND_FEET_Y = { min: 352, max: 378 }

// Animaciones que se usan (la de aterrizar esta en la hoja pero todavia no).
type PlayedAnimation = 'idle' | 'walk' | 'takeoff' | 'fly'
const PLAYED_ANIMATIONS: PlayedAnimation[] = ['idle', 'walk', 'takeoff', 'fly']

const FPS: Record<BirdSpecies, Record<PlayedAnimation, number>> = {
  gorrion: { idle: 5, walk: 10, takeoff: 14, fly: 14 },
  paloma: { idle: 4, walk: 8, takeoff: 12, fly: 10 },
  gaviota: { idle: 4, walk: 8, takeoff: 11, fly: 8 },
}

// Cuanto salen las aves segun la hora y el clima (0 a 1). Se multiplican: de noche y con lluvia no hay.
const TIME_ACTIVITY: Record<TimeName, number> = { amanecer: 1, mediodia: 1, atardecer: 0.8, anochecer: 0 }
const WEATHER_ACTIVITY: Record<WeatherName, number> = {
  despejado: 1,
  nublado: 0.8,
  nevado: 0.3,
  'niebla espesa': 0.4,
  lluvioso: 0,
}

export function birdActivity(time: TimeName, weather: WeatherName): number {
  return TIME_ACTIVITY[time] * WEATHER_ACTIVITY[weather]
}

type BirdState = PlayedAnimation

interface Bird {
  sprite: Phaser.GameObjects.Sprite
  species: BirdSpecies
  ground: boolean
  state: BirdState
  vx: number
  vy: number
  // Altura media del vuelo (el pajaro sube y baja un poco alrededor) y fase de ese vaiven.
  baseY: number
  phase: number
  // Segundos hasta cambiar de idle a walk, o hasta acabar el despegue.
  timer: number
  walkDirection: 1 | -1
  // x a la que se asusta (cada una distinta para que no salgan todas a la vez).
  scareX: number
}

export interface Birds {
  setActivity(level: number): void
  setPaused(paused: boolean): void
  // `dt`: segundos reales. `worldDt`: segundos a la velocidad del mundo (cero si esta parado).
  update(dt: number, worldDt: number): void
  destroy(): void
}

const random = (min: number, max: number): number => min + Math.random() * (max - min)
const randomInt = (min: number, max: number): number => Math.floor(random(min, max + 1))
const pick = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]
const randomDirection = (): 1 | -1 => (Math.random() < 0.5 ? 1 : -1)

export function createBirds(scene: Phaser.Scene): Birds {
  BIRD_SPECIES_NAMES.forEach((species) => {
    const { texture } = BIRD_SPECIES[species]
    scene.textures.get(texture).setFilter(Phaser.Textures.FilterMode.LINEAR)
    PLAYED_ANIMATIONS.forEach((animation) => {
      const key = birdAnimationKey(species, animation)
      if (scene.anims.exists(key)) return
      const { row, frames } = BIRD_ANIMATIONS[animation]
      scene.anims.create({
        key,
        frames: scene.anims.generateFrameNumbers(texture, { start: row * BIRD_COLUMNS, end: row * BIRD_COLUMNS + frames - 1 }),
        frameRate: FPS[species][animation],
        repeat: animation === 'takeoff' ? 0 : -1,
      })
    })
  })

  const birds: Bird[] = []
  let activity = 1
  let paused = false
  let skyTimer = 1.5
  let groundTimer = 3

  const play = (bird: Bird, state: BirdState, startFrame?: number): void => {
    bird.state = state
    const key = birdAnimationKey(bird.species, state)
    bird.sprite.play(startFrame === undefined ? key : { key, startFrame })
  }

  const create = (species: BirdSpecies, x: number, y: number, ground: boolean): Bird => {
    const sprite = scene.add
      .sprite(x, y, BIRD_SPECIES[species].texture)
      .setScale(ground ? GROUND_SCALE : SKY_SCALE)
      .setDepth(ground ? GROUND_DEPTH : SKY_DEPTH)
    const bird: Bird = {
      sprite,
      species,
      ground,
      state: 'idle',
      vx: 0,
      vy: 0,
      baseY: y,
      phase: random(0, Math.PI * 2),
      timer: random(1, 3),
      walkDirection: randomDirection(),
      scareX: SCARE_X + random(-30, 40),
    }
    birds.push(bird)
    return bird
  }

  const remove = (bird: Bird): void => {
    bird.sprite.destroy()
    birds.splice(birds.indexOf(bird), 1)
  }

  const spawnSkyFlock = (): void => {
    const species = pick(BIRD_SPECIES_NAMES)
    const count = species === 'gorrion' ? randomInt(2, 4) : species === 'paloma' ? randomInt(1, 3) : randomInt(1, 2)
    const direction = randomDirection()
    // Mas rapidas; las que van a la izquierda (con el fondo) un poco mas, para adelantar a las casas (120 px/s).
    const speed = random(100, 150) + (direction < 0 ? 40 : 0)
    const height = random(45, 150)
    const startX = direction === 1 ? -OFFSCREEN : SCREEN_WIDTH + OFFSCREEN
    for (let i = 0; i < count; i++) {
      const bird = create(species, startX - direction * i * random(22, 38), height + random(-16, 16), false)
      bird.baseY = bird.sprite.y
      bird.vx = direction * speed * random(0.92, 1.08)
      bird.sprite.setFlipX(direction < 0)
      play(bird, 'fly', randomInt(0, BIRD_ANIMATIONS.fly.frames - 1))
    }
  }

  const spawnGroundBird = (): void => {
    const species = pick(BIRD_SPECIES_NAMES)
    const feetY = random(GROUND_FEET_Y.min, GROUND_FEET_Y.max)
    const startX = SCREEN_WIDTH + OFFSCREEN + random(0, 40)
    const centerToFeet = BIRD_SPECIES[species].feetBelowCenter * GROUND_SCALE
    const bird = create(species, startX, feetY - centerToFeet, true)
    bird.sprite.setFlipX(Math.random() < 0.5)
    play(bird, 'idle', randomInt(0, BIRD_ANIMATIONS.idle.frames - 1))
  }

  const scare = (bird: Bird): void => {
    bird.vx = random(60, 100)
    bird.vy = -random(55, 85)
    bird.timer = BIRD_ANIMATIONS.takeoff.frames / FPS[bird.species].takeoff
    bird.sprite.setFlipX(false)
    play(bird, 'takeoff')
  }

  const updateGround = (bird: Bird, dt: number, worldDt: number): void => {
    const sprite = bird.sprite
    sprite.x -= WORLD_SPEED * worldDt
    if (bird.state === 'idle' || bird.state === 'walk') {
      if (bird.state === 'walk') sprite.x += bird.walkDirection * WALK_SPEED * dt
      bird.timer -= dt
      if (bird.timer <= 0) {
        if (bird.state === 'idle') {
          bird.walkDirection = randomDirection()
          sprite.setFlipX(bird.walkDirection < 0)
          bird.timer = random(1, 2.5)
          play(bird, 'walk')
        } else {
          bird.timer = random(1, 3)
          play(bird, 'idle')
        }
      }
      if (sprite.x < bird.scareX || activity === 0) scare(bird)
      return
    }
    if (bird.state === 'takeoff') {
      bird.timer -= dt
      if (bird.timer <= 0) play(bird, 'fly')
      return
    }
    // Huyendo: sube y se aleja, frenando poco a poco la subida.
    sprite.x += bird.vx * dt - SKY_DRIFT * worldDt
    sprite.y += bird.vy * dt
    bird.vy = Math.min(bird.vy + 35 * dt, -15)
  }

  const updateSky = (bird: Bird, dt: number, worldDt: number): void => {
    const sprite = bird.sprite
    bird.phase += dt * 2.2
    sprite.x += bird.vx * dt - SKY_DRIFT * worldDt
    sprite.y = bird.baseY + Math.sin(bird.phase) * 5
  }

  const isGone = (bird: Bird): boolean => {
    const { x, y } = bird.sprite
    if (y < -60) return true
    if (bird.ground && bird.state !== 'fly') return x < -OFFSCREEN
    return bird.vx > 0 ? x > SCREEN_WIDTH + OFFSCREEN * 2 : x < -OFFSCREEN * 2
  }

  return {
    setActivity(level) {
      activity = level
    },
    setPaused(value) {
      paused = value
      birds.forEach(({ sprite }) => (paused ? sprite.anims.pause() : sprite.anims.resume()))
    },
    update(rawDt, worldDt) {
      if (paused) return
      const dt = Math.min(rawDt, 0.1)
      skyTimer -= dt * activity
      groundTimer -= dt * activity
      if (skyTimer <= 0) {
        spawnSkyFlock()
        skyTimer = random(5, 11)
      }
      if (groundTimer <= 0) {
        // Un solo ave en el suelo a la vez.
        if (!birds.some((bird) => bird.ground && bird.state !== 'fly')) spawnGroundBird()
        groundTimer = random(8, 16)
      }
      birds.slice().forEach((bird) => {
        if (bird.ground) updateGround(bird, dt, worldDt)
        else updateSky(bird, dt, worldDt)
        if (isGone(bird)) remove(bird)
      })
    },
    destroy() {
      birds.forEach(({ sprite }) => sprite.destroy())
      birds.length = 0
    },
  }
}

