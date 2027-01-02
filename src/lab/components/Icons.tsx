// Iconos de la franja compacta: dibujados con SVG para no depender de emojis ni de fuentes.
export function PlayIcon() {
  return (
    <svg className="lab-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  )
}

export function PauseIcon() {
  return (
    <svg className="lab-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
    </svg>
  )
}

export function MinusIcon() {
  return (
    <svg className="lab-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 11h14v2H5z" />
    </svg>
  )
}

export function PlusIcon() {
  return (
    <svg className="lab-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z" />
    </svg>
  )
}
