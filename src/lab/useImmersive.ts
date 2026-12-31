import { useCallback, useEffect, useState } from 'react'

// Modo inmersivo: pone la pagina a pantalla completa y, si el movil lo permite, la fuerza en
// horizontal. Sirve para probar el juego con el movil girado, sin los controles del laboratorio.
// En iPhone el navegador no ofrece pantalla completa para paginas, y `supported` sale falso.
export interface Immersive {
  supported: boolean
  active: boolean
  enter: () => void
  exit: () => void
}

export function useImmersive(): Immersive {
  const [active, setActive] = useState(false)
  const supported = typeof document.documentElement.requestFullscreen === 'function'

  useEffect(() => {
    const sync = () => setActive(document.fullscreenElement !== null)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  const enter = useCallback(() => {
    if (!supported) return
    document.documentElement
      .requestFullscreen()
      // Girar la pantalla solo lo permiten algunos navegadores y solo en pantalla completa.
      .then(() => screen.orientation.lock('landscape'))
      .catch(() => undefined)
  }, [supported])

  const exit = useCallback(() => {
    if (document.fullscreenElement !== null) document.exitFullscreen().catch(() => undefined)
    try {
      screen.orientation.unlock()
    } catch {
      // Sin soporte: no hay nada que soltar.
    }
  }, [])

  return { supported, active, enter, exit }
}
