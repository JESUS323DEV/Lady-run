import ChoiceGroup from '../components/ChoiceGroup'
import { TIME_LABELS, TIME_ORDER, WEATHER_LABELS, sortByOrder, toOptions } from '../labels'

// Ambientacion: hora del dia y clima, los dos ejes independientes de la biblioteca.
import type { PanelProps } from '../sections'

export default function AmbiencePanel({ lab }: PanelProps) {
  return (
    <>
      <ChoiceGroup
        label="Hora del día"
        options={toOptions(sortByOrder(lab.times, TIME_ORDER), TIME_LABELS)}
        value={lab.time}
        onChange={lab.changeTime}
      />
      <ChoiceGroup
        label="Clima"
        options={toOptions(lab.weathers, WEATHER_LABELS)}
        value={lab.weather}
        onChange={lab.changeWeather}
      />
    </>
  )
}
