import { useMemo } from 'react'
import { useWeather } from '../context/WeatherContext'
import { mapWeatherCodeToCondition } from '../utils/weatherMapping'
import { WeatherIcon } from './WeatherIcon'

function formatDayShort(isoDate: string) {
  const d = new Date(isoDate)
  if (!Number.isFinite(d.getTime())) return isoDate
  return d.toLocaleDateString(undefined, { weekday: 'short' })
}

export function Forecast7Day() {
  const { weather } = useWeather()

  const items = useMemo(() => {
    if (!weather) return []
    return weather.daily.slice(0, 7).map((d) => {
      const cond = mapWeatherCodeToCondition(d.weatherCode, { isNight: false })
      return { ...d, conditionKey: cond.key, conditionLabel: cond.label }
    })
  }, [weather])

  if (!weather) return null

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
      <h2 className="text-sm font-semibold text-white/80">7-Day Forecast</h2>
      <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
        {items.map((d) => (
          <div
            key={d.time}
            className="min-w-[132px] flex-1 rounded-xl border border-white/10 bg-white/5 p-3"
          >
            <div className="text-xs font-medium text-white/60">{formatDayShort(d.time)}</div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <WeatherIcon conditionKey={d.conditionKey} className="h-7 w-7 text-cyan-200" />
              <div className="text-xs font-semibold text-white/80">
                {d.maxTempC == null ? '--' : `${Math.round(d.maxTempC)}°`}
              </div>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-white/70">
              <span>Low</span>
              <span>{d.minTempC == null ? '--' : `${Math.round(d.minTempC)}°`}</span>
            </div>
            {d.maxPrecipitationProbability != null && (
              <div className="mt-2 text-[11px] text-white/60">
                Precip. {Math.round(d.maxPrecipitationProbability)}%
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

