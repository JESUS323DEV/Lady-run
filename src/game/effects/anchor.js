import { mod } from './utils.js'

// Anclaje al fondo: convierte una coordenada de la imagen del fondo en coordenada de pantalla
// para un fondo que se desplaza a `speed` px/s y se repite cada `loopWidth` px.
// Lo usan los efectos que deben seguir a un elemento del dibujo (una chimenea, una ventana).
//
// El periodo es exactamente `loopWidth`, el mismo del fondo, para que el efecto no se
// desfase respecto al dibujo. Devuelve la x en [-margin, loopWidth - margin). El fondo se ve
// en dos copias contiguas, asi que el mismo punto esta tambien en `x + loopWidth`: quien
// dibuja halos que pueden cruzar el borde debe dibujar tambien esa segunda posicion.
export function anchorX(imageX, t, { speed, loopWidth, margin = 120 }) {
  return mod(imageX - t * speed + margin, loopWidth) - margin
}
