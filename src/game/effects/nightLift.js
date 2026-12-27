import Phaser from 'phaser'
import { blobTexture } from './textures.js'
import { createEffect } from './createEffect.js'

// Aclara personajes de noche. Los sprites quedan por debajo de la penumbra del escenario y se
// pierden; este efecto dibuja encima de la penumbra una copia de cada uno (misma imagen,
// posicion, escala y sentido), teñida de azul suave, y detras un halo calido muy leve. La
// intensidad (0 a 1) es el nivel de noche: con 0 no se ve nada.
//
// Opciones:
//   targets     lista de {sprite, height, depth}: el sprite a copiar (con los pies en su y), la altura
//               en pantalla del personaje, que fija el tamaño del halo, y opcionalmente su propio
//               depth (para que unos queden por encima de otros, como Lady sobre los aldeanos)
//   tint        color Phaser de la copia (cuanto mas claro, mas se aclara el personaje)
//   haloColor   color Phaser del halo
//   haloOpacity opacidad maxima del halo (0 lo quita)
//   depth       orden de dibujado (por encima de la penumbra, por debajo del cielo nocturno)
//   intensity   multiplicador de opacidad
export function createNightLift(scene, options = {}) {
  const c = {
    targets: [],
    tint: 0x8294cc,
    haloColor: 0xffb468,
    haloOpacity: 0.16,
    depth: 20.2,
    intensity: 0,
    ...options,
  }
  const blob = blobTexture(scene)

  // Los halos se crean antes que las copias para quedar por detras.
  const items = c.targets.map(({ sprite, height, depth }) => ({ sprite, height, depth: depth ?? c.depth, halo: null, copy: null }))
  items.forEach((item) => {
    item.halo = scene.add.image(0, 0, blob).setTint(c.haloColor).setBlendMode(Phaser.BlendModes.ADD)
      .setDisplaySize(item.height * 2.6, item.height * 2.2).setDepth(item.depth)
  })
  items.forEach((item) => {
    const { sprite } = item
    item.copy = scene.add.sprite(0, 0, sprite.texture.key, sprite.frame.name)
      .setOrigin(sprite.originX, sprite.originY).setTint(c.tint).setDepth(item.depth)
  })

  return createEffect({
    objects: items.flatMap((item) => [item.halo, item.copy]),
    intensity: c.intensity,
    draw(t, level) {
      items.forEach(({ sprite, height, halo, copy }) => {
        const visible = sprite.visible && level > 0.001
        copy.setVisible(visible)
        halo.setVisible(visible && c.haloOpacity > 0)
        if (!visible) return
        copy.setPosition(sprite.x, sprite.y).setFrame(sprite.frame.name)
          .setFlipX(sprite.flipX).setScale(sprite.scaleX, sprite.scaleY).setAlpha(level)
        halo.setPosition(sprite.x, sprite.y - height / 2).setAlpha(c.haloOpacity * level)
      })
    },
  })
}
