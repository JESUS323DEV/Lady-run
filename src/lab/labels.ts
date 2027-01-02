// Nombres amigables de la interfaz. Las claves son las de la biblioteca (sceneries.js,
// ambiences.js); si una clave nueva no esta aqui, se muestra su nombre tecnico con formato.
import type { DoubleJumpChoice, ObstacleCategory, SceneryCategory, SceneryName, TimeName, WeatherName } from './useLab'

type Labels<N extends string> = Partial<Record<N, string>>

export interface Option<V extends string> {
  value: V
  label: string
}

export const CATEGORY_LABELS: Labels<SceneryCategory> = {
  ciudad: 'Ciudad',
  minas: 'Minas',
  pradera: 'Pradera',
}

export const OBSTACLE_CATEGORY_LABELS: Labels<ObstacleCategory> = {
  terrestre: 'Terrestres',
  aereo: 'Aéreos',
}

export const SCENERY_LABELS: Labels<SceneryName> = {
  ciudad: 'Ciudad medieval',
  'minas-desierto': 'Minas del desierto',
  'minas-desierto-2': 'Minas del desierto 2',
  'minas-bosque': 'Minas del bosque',
  'minas-nevadas': 'Minas nevadas',
  pradera: 'Pradera del río',
  'pradera-capas': 'Pradera por capas (prueba)',
  'pradera-aldea': 'Aldea al otro lado del puente (prueba)',
  'ciudad-capas': 'Ciudad por capas (prueba)',
}

export const TIME_LABELS: Labels<TimeName> = {
  amanecer: 'Amanecer',
  mediodia: 'Mediodía',
  atardecer: 'Atardecer',
  anochecer: 'Anochecer',
}

export const WEATHER_LABELS: Labels<WeatherName> = {
  despejado: 'Despejado',
  nublado: 'Nublado',
  'niebla espesa': 'Niebla espesa',
  lluvioso: 'Lluvioso',
  nevado: 'Nevado',
}

// Orden de las horas en la interfaz (cronologico). Lo que no este en la lista va al final.
// Estilos del doble salto que se pueden probar en la pestaña Jugar.
export const DOUBLE_JUMP_OPTIONS: Option<DoubleJumpChoice>[] = [
  { value: 'alternar', label: 'Alternar' },
  { value: 'voltereta', label: 'Voltereta' },
  { value: 'barril', label: 'Barril' },
  { value: 'giro', label: 'Giro' },
  { value: 'picado', label: 'Picado' },
]

export const TIME_ORDER: TimeName[] = ['amanecer', 'mediodia', 'atardecer', 'anochecer']

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1)

// Nombre amigable de una clave: el de la tabla o, si falta, la clave con espacios y mayuscula.
export const labelOf = <N extends string>(labels: Labels<N>, name: N): string => labels[name] ?? capitalize(name.replace(/-/g, ' '))

// Ordena nombres segun una lista de orden; los que no aparecen conservan su orden al final.
export const sortByOrder = <N extends string>(names: readonly N[], order: readonly N[]): N[] => {
  const rank = (name: N): number => {
    const index = order.indexOf(name)
    return index === -1 ? order.length : index
  }
  return [...names].sort((a, b) => rank(a) - rank(b))
}

// Convierte nombres tecnicos en opciones {value, label} para los selectores de la interfaz.
export const toOptions = <N extends string>(names: readonly N[], labels: Labels<N>): Option<N>[] => names.map((name) => ({ value: name, label: labelOf(labels, name) }))
