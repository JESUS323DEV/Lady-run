import { useEffect, useState } from 'react'

// Movil apaisado (y ventanas apaisadas de poca altura): el juego ocupa toda la pantalla y los controles
// pasan a una franja fina arriba. Es la misma condicion que usa lab.css para ocultar el titulo.
const COMPACT_QUERY = '(orientation: landscape) and (max-height: 34rem)'

export function useCompact(): boolean {
  const [compact, setCompact] = useState(() => window.matchMedia(COMPACT_QUERY).matches)

  useEffect(() => {
    const query = window.matchMedia(COMPACT_QUERY)
    const sync = () => setCompact(query.matches)
    query.addEventListener('change', sync)
    sync()
    return () => query.removeEventListener('change', sync)
  }, [])

  return compact
}
