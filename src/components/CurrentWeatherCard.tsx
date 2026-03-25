import { CloudRain, Droplets, Wind } from 'lucide-react'
import { useMemo } from 'react'
import { useWeather } from '../context/WeatherContext'
import { WeatherIcon } from './WeatherIcon'

function formatTemp(c: number | null | undefined) {
  if (c == null) return '--'
  return `${Math.round(c)}°C`
}

export function CurrentWeatherCard() {
  const { weather } = useWeather()

  const icon = useMemo(() => {
    if (!weather) return null
    return <WeatherIcon conditionKey={weather.conditionKey} className="h-12 w-12 text-cyan-200" />
  }, [weather])

  if (!weather) return null

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-white/60">Current</div>
          <div className="mt-2 flex items-center gap-3">
            {icon}
            <div>
              <div className="text-4xl font-semibold text-white">
                {formatTemp(weather.currentTemperatureC)}
              </div>
              <div className="mt-1 text-sm text-white/70">
                {weather.conditionLabel}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="flex items-center gap-2 text-xs text-white/70">
            <Wind className="h-4 w-4 text-sky-200" />
            Wind
          </div>
          <div className="mt-2 text-sm font-semibold text-white">
            {weather.windSpeedKph == null ? '--' : `${weather.windSpeedKph} km/h`}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-3 col-span-1">
          <div className="flex items-center gap-2 text-xs text-white/70">
            <Droplets className="h-4 w-4 text-indigo-200" />
            Humidity
          </div>
          <div className="mt-2 text-sm font-semibold text-white">
            {weather.humidityPercent == null ? '--' : `${weather.humidityPercent}%`}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-3 col-span-1">
          <div className="flex items-center gap-2 text-xs text-white/70">
            <CloudRain className="h-4 w-4 text-fuchsia-200" />
            UV
          </div>
          <div className="mt-2 text-sm font-semibold text-white">
            {weather.uvIndex == null ? '--' : Math.round(weather.uvIndex)}
          </div>
        </div>
      </div>
    </div>
  )
}

