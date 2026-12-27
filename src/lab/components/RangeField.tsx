interface RangeFieldProps {
  label: string
  min: number
  max: number
  step: number
  value: number
  // Texto del valor actual (por ejemplo "x1.5" o "90 px").
  format: (value: number) => string
  onChange: (value: number) => void
}

// Deslizador con su nombre y el valor actual al lado.
export default function RangeField({ label, min, max, step, value, format, onChange }: RangeFieldProps) {
  return (
    <label className="lab-speed">
      <span className="lab-field-label">{label}</span>
      <input
        className="lab-speed-range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <output className="lab-speed-value">{format(value)}</output>
    </label>
  )
}
