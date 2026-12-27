import { useEffect, useRef } from 'react'
import type { ObstacleDef } from '../useLab'

interface ObstacleThumbProps {
  obstacle: ObstacleDef
}

// Miniatura de un obstaculo. Se dibuja en un canvas para respetar la duracion original de cada
// fotograma (que en algunos obstaculos no es igual) sin recurrir a estilos en linea.
export default function ObstacleThumb({ obstacle }: ObstacleThumbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const { sheet, frameWidth, frameHeight, frameDurations } = obstacle
    const total = frameDurations.reduce((sum, ms) => sum + ms, 0)
    const image = new Image()
    let frameRequest = 0
    let stopped = false

    const draw = (frame: number) => {
      ctx.clearRect(0, 0, frameWidth, frameHeight)
      ctx.drawImage(image, frame * frameWidth, 0, frameWidth, frameHeight, 0, 0, frameWidth, frameHeight)
    }

    const frameAt = (now: number): number => {
      let rest = now % total
      for (let i = 0; i < frameDurations.length; i++) {
        rest -= frameDurations[i]
        if (rest < 0) return i
      }
      return 0
    }

    const tick = (now: number) => {
      if (stopped) return
      draw(frameAt(now))
      frameRequest = requestAnimationFrame(tick)
    }

    image.onload = () => {
      if (stopped) return
      if (frameDurations.length > 1) frameRequest = requestAnimationFrame(tick)
      else draw(0)
    }
    image.src = sheet

    return () => {
      stopped = true
      cancelAnimationFrame(frameRequest)
    }
  }, [obstacle])

  return <canvas ref={canvasRef} className="lab-card-thumb" width={obstacle.frameWidth} height={obstacle.frameHeight} aria-hidden="true" />
}
