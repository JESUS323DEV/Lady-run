import { Composition } from 'remotion'
import { Placeholder } from './Placeholder.jsx'

// Composicion de comprobacion del entorno. Se sustituira por las cinematicas reales.
export const Root = () => (
  <Composition
    id="Placeholder"
    component={Placeholder}
    durationInFrames={60}
    fps={30}
    width={1280}
    height={720}
  />
)
