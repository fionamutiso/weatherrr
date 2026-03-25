import type { WeatherAlert, AlertSeverity } from './weatherAlerts'

function makeId() {
  return Math.random().toString(16).slice(2)
}

function mapSeverityFromTags(tags: string[]): AlertSeverity {
  const t = tags.join(' ').toLowerCase()
  if (t.includes('extreme') || t.includes('danger') || t.includes('severe')) return 'danger'
  if (t.includes('watch') || t.includes('warning') || t.includes('storm')) return 'warning'
  return 'info'
}

export async function fetchOpenWeatherAlerts(input: {
  latitude: number
  longitude: number
  apiKey: string
}): Promise<WeatherAlert[]> {
  const { latitude, longitude, apiKey } = input
  const url = new URL('https://api.openweathermap.org/data/3.0/onecall')
  url.searchParams.set('lat', String(latitude))
  url.searchParams.set('lon', String(longitude))
  url.searchParams.set('units', 'metric')
  // We only need the alerts payload; exclude everything else for smaller responses.
  url.searchParams.set('exclude', 'current,minutely,hourly,daily')
  url.searchParams.set('appid', apiKey)

  const res = await fetch(url)
  if (!res.ok) throw new Error(`OpenWeather alerts failed (${res.status})`)

  type OneCallResponse = {
    alerts?: Array<{
      id?: unknown
      event?: unknown
      description?: unknown
      tags?: unknown
    }>
  }

  const data = (await res.json()) as unknown as OneCallResponse
  const alerts = Array.isArray(data.alerts) ? data.alerts : []
  if (alerts.length === 0) return []

  return alerts
    .map((a) => {
      const tags: string[] = Array.isArray(a.tags)
        ? a.tags.filter((t): t is string => typeof t === 'string')
        : []
      const severity = mapSeverityFromTags(tags)
      return {
        id: String(a.id ?? makeId()),
        severity,
        title: String(a.event ?? 'Weather Alert'),
        description: String(a.description ?? ''),
      } satisfies WeatherAlert
    })
    .filter((a) => a.description || a.title)
}

