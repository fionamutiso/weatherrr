import { useMemo } from 'react'
import { useWeather } from '../context/WeatherContext'

function toY(tempC: number, min: number, max: number, height: number) {
  if (max === min) return height / 2
  const t = (tempC - min) / (max - min)
  return height - t * height
}

export function HourlyGraph() {
  const { weather } = useWeather()

  const points = useMemo(() => {
    const slice = (weather?.hourly ?? [])
      .filter((p) => p.temperatureC != null)
      .slice(0, 12) // next ~12 points

    const temps = slice.map((p) => p.temperatureC as number)
    if (temps.length === 0) return null

    const min = Math.min(...temps)
    const max = Math.max(...temps)

    const width = 720
    const height = 160

    const step = width / Math.max(1, slice.length - 1)
    const coords = slice.map((p, idx) => {
      const x = idx * step
      const temp = p.temperatureC as number
      const y = toY(temp, min, max, height)
      return { x, y, temp }
    })

    const poly = coords.map((c) => `${c.x},${c.y}`).join(' ')
    return { coords, poly, min, max, width, height }
  }, [weather])

  if (!weather || !points) return null

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${points.width} ${points.height}`}
        className="h-40 w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tempStroke" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="rgba(56,189,248,0.9)" />
            <stop offset="50%" stopColor="rgba(168,85,247,0.85)" />
            <stop offset="100%" stopColor="rgba(59,130,246,0.8)" />
          </linearGradient>
          <linearGradient id="tempFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="rgba(168,85,247,0.25)" />
            <stop offset="100%" stopColor="rgba(168,85,247,0)" />
          </linearGradient>
        </defs>

        <path
          d={`M ${points.coords[0].x} ${points.height} L ${points.poly.replaceAll(
            ',',
            ' ',
          )} L ${points.coords[points.coords.length - 1].x} ${points.height} Z`}
          fill="url(#tempFill)"
          stroke="none"
        />

        <polyline
          points={points.poly}
          fill="none"
          stroke="url(#tempStroke)"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
          style={{ filter: 'drop-shadow(0 10px 18px rgba(168,85,247,0.25))' }}
        />
      </svg>

      <div className="mt-2 flex items-center justify-between text-xs text-white/60">
        <span>{Math.round(points.max)}°C</span>
        <span>{Math.round(points.min)}°C</span>
      </div>
    </div>
  )
}

