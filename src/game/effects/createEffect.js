// Contrato comun de todos los efectos.
//
// Cada efecto devuelve:
//   update(t)          calcula su estado para el instante t (segundos); no hace nada si esta desactivado
//   setEnabled(bool)   lo activa o lo desactiva (oculta sus objetos) sin afectar a los demas
//   setIntensity(n)    multiplica su opacidad (1 = valor configurado); solo tiene sentido en efectos visibles
//   destroy()          libera sus objetos de Phaser
//   enabled, intensity propiedades de solo lectura
//
// `objects` son los objetos de Phaser que crea el efecto y `draw(t, intensity)` los coloca.
export function createEffect({ objects, draw, intensity = 1 }) {
  let enabled = true
  let level = intensity
  let lastT = 0
  let destroyed = false

  return {
    update(t) {
      lastT = t
      if (enabled && !destroyed) draw(t, level)
    },
    setEnabled(value) {
      if (value === enabled || destroyed) return
      enabled = value
      objects.forEach((o) => o.setVisible(value))
      if (value) draw(lastT, level)
    },
    setIntensity(value) {
      level = value
      if (enabled && !destroyed) draw(lastT, level)
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      objects.forEach((o) => {
        if (o.scene) o.destroy()
      })
      objects.length = 0
    },
    get enabled() {
      return enabled
    },
    get intensity() {
      return level
    },
  }
}
