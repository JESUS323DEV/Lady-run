// Grupo de opciones excluyentes (una sola activa), pensado para tocar con el dedo. Sustituye a
// los desplegables: todas las opciones se ven a la vez. `options` es [{value, label}].
import type { Option } from '../labels'

interface ChoiceGroupProps<V extends string> {
  label: string
  options: Option<V>[]
  value: V
  onChange: (value: V) => void
}

export default function ChoiceGroup<V extends string>({ label, options, value, onChange }: ChoiceGroupProps<V>) {
  return (
    <div className="lab-field">
      <span className="lab-field-label">{label}</span>
      <div className="lab-choices" role="radiogroup" aria-label={label}>
        {options.map((option) => {
          const active = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              className={active ? 'lab-choice lab-choice-active' : 'lab-choice'}
              onClick={() => onChange(option.value)}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
