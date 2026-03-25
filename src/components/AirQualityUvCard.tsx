import { useMemo } from 'react'
import { useWeather } from '../context/WeatherContext'

function aqiHealthHint(aqi: number): { label: string; tone: string; desc: string } {
  if (aqi <= 50)
    return { label: 'Good', tone: 'text-emerald-200', desc: 'Air quality is satisfactory.' }
  if (aqi <= 100)
    return {
      label: 'Moderate',
      tone: 'text-lime-200',
      desc: 'Sensitive individuals should consider reducing prolonged outdoor activity.',
    }
  if (aqi <= 150)
    return {
      label: 'Unhealthy (SG)',
      tone: 'text-amber-200',
      desc: 'Sensitive groups may experience health effects. Consider limiting exposure.',
    }
  if (aqi <= 200)
    return {
      label: 'Unhealthy',
      tone: 'text-orange-200',
      desc: 'Everyone may begin to experience health effects. Reduce outdoor activity.',
    }
  if (aqi <= 300)
    return {
      label: 'Very Unhealthy',
      tone: 'text-red-200',
      desc: 'Health alert: the risk of respiratory effects is increased.',
    }
  return {
    label: 'Hazardous',
    tone: 'text-rose-200',
    desc: 'Emergency conditions. Avoid outdoor activity.',
  }
}

function uvHealthHint(uv: number): { label: string; tone: string; desc: string } {
  if (uv <= 2) return { label: 'Low', tone: 'text-emerald-200', desc: 'Minimal sun protection needed.' }
  if (uv <= 5)
    return { label: 'Moderate', tone: 'text-lime-200', desc: 'Use SPF and sunglasses if outdoors.' }
  if (uv <= 7)
    return { label: 'High', tone: 'text-amber-200', desc: 'Seek shade and reapply SPF if needed.' }
  if (uv <= 10)
    return { label: 'Very High', tone: 'text-orange-200', desc: 'Protection required. Limit direct sun.' }
  return { label: 'Extreme', tone: 'text-rose-200', desc: 'Avoid prolonged exposure. Use strong protection.' }
}

export function AirQualityUvCard() {
  const { weather } = useWeather()
  const usAqi = weather?.airQuality?.usAqi ?? null
  const uv = weather?.uvIndex ?? null

  const aqiMeta = useMemo(() => {
    if (usAqi == null) return null
    return aqiHealthHint(usAqi)
  }, [usAqi])

  const uvMeta = useMemo(() => {
    if (uv == null) return null
    return uvHealthHint(uv)
  }, [uv])

  if (!weather) return null

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
      <h2 className="text-sm font-semibold text-white/80">Air Quality & UV</h2>

      <div className="mt-4 grid gap-3">
        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-white/60">Air Quality (US AQI)</div>
              <div className="mt-1 text-2xl font-semibold text-white">
                {usAqi == null ? '--' : usAqi}
              </div>
            </div>
            <div className="text-right">
              <div className={`text-sm font-semibold ${aqiMeta?.tone ?? 'text-white/70'}`}>
                {aqiMeta?.label ?? '—'}
              </div>
              <div className="mt-1 text-xs text-white/60">{aqiMeta?.desc ?? ''}</div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-white/60">UV Index</div>
              <div className="mt-1 text-2xl font-semibold text-white">
                {uv == null ? '--' : Math.round(uv)}
              </div>
            </div>
            <div className="text-right">
              <div className={`text-sm font-semibold ${uvMeta?.tone ?? 'text-white/70'}`}>
                {uvMeta?.label ?? '—'}
              </div>
              <div className="mt-1 text-xs text-white/60">{uvMeta?.desc ?? ''}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

