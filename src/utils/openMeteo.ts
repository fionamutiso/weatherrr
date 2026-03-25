export type LatLng = { latitude: number; longitude: number }

export type CitySearchResult = LatLng & {
  name: string
  country?: string
  admin1?: string
}

type GeocodingResponse = {
  results?: Array<{
    latitude?: unknown
    longitude?: unknown
    name?: unknown
    country?: unknown
    admin1?: unknown
  }>
}

const OPEN_METEO_FORECAST_URL =
  import.meta.env.VITE_OPENMETEO_FORECAST_URL ??
  'https://api.open-meteo.com/v1/forecast'

const OPEN_METEO_GEOCODING_URL =
  import.meta.env.VITE_OPENMETEO_GEOCODING_URL ??
  'https://geocoding-api.open-meteo.com/v1/search'

const OPEN_METEO_REVERSE_URL =
  import.meta.env.VITE_OPENMETEO_REVERSE_URL ??
  'https://geocoding-api.open-meteo.com/v1/reverse'

const OPEN_METEO_AIR_QUALITY_URL =
  import.meta.env.VITE_OPENMETEO_AIR_QUALITY_URL ??
  'https://air-quality-api.open-meteo.com/v1/air-quality'

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const n = Number(value)
    if (Number.isFinite(n)) return n
  }
  return null
}

export async function geocodeCity(city: string): Promise<CitySearchResult> {
  const url = new URL(OPEN_METEO_GEOCODING_URL)
  url.searchParams.set('name', city)
  url.searchParams.set('count', '1')
  url.searchParams.set('language', 'en')
  url.searchParams.set('format', 'json')

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Geocoding failed (${res.status})`)

  const data = (await res.json()) as unknown as GeocodingResponse
  const first = data.results?.[0]
  if (!first) throw new Error('City not found')

  const latitude = asNumber(first.latitude)
  const longitude = asNumber(first.longitude)
  if (latitude == null || longitude == null) throw new Error('Invalid geo data')

  return {
    latitude,
    longitude,
    name: String(first.name ?? city),
    country: typeof first.country === 'string' ? first.country : undefined,
    admin1: typeof first.admin1 === 'string' ? first.admin1 : undefined,
  }
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
): Promise<Omit<CitySearchResult, 'latitude' | 'longitude'>> {
  const url = new URL(OPEN_METEO_REVERSE_URL)
  url.searchParams.set('latitude', String(latitude))
  url.searchParams.set('longitude', String(longitude))
  url.searchParams.set('language', 'en')
  url.searchParams.set('format', 'json')

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Reverse geocoding failed (${res.status})`)

  const data = (await res.json()) as unknown as GeocodingResponse
  const first = data.results?.[0]

  return {
    name: String(first?.name ?? `${latitude.toFixed(2)},${longitude.toFixed(2)}`),
    country: typeof first?.country === 'string' ? first.country : undefined,
    admin1: typeof first?.admin1 === 'string' ? first.admin1 : undefined,
  }
}

export type ForecastCurrent = {
  time: string
  interval?: number
  temperature_2m?: number
  relative_humidity_2m?: number
  wind_speed_10m?: number
  weather_code?: number
  uv_index?: number
  [key: string]: unknown
}

export type ForecastHourly = {
  time: string[]
  temperature_2m?: number[]
  relative_humidity_2m?: number[]
  wind_speed_10m?: number[]
  weather_code?: number[]
  precipitation_probability?: number[]
  uv_index?: number[]
  is_day?: number[]
  [key: string]: unknown
}

export type ForecastDaily = {
  time: string[]
  temperature_2m_min?: number[]
  temperature_2m_max?: number[]
  weather_code?: number[]
  precipitation_probability_max?: number[]
  [key: string]: unknown
}

export type ForecastResponse = {
  latitude: number
  longitude: number
  timezone: string
  current: ForecastCurrent
  hourly: ForecastHourly
  daily: ForecastDaily
}

export async function fetchForecast(
  latitude: number,
  longitude: number,
): Promise<ForecastResponse> {
  const url = new URL(OPEN_METEO_FORECAST_URL)
  url.searchParams.set('latitude', String(latitude))
  url.searchParams.set('longitude', String(longitude))
  url.searchParams.set('timezone', 'auto')
  url.searchParams.set('forecast_days', '7')
  // UV index is backed by GFS013/GFS models; without this, UV can be missing/null.
  url.searchParams.set('models', 'gfs_seamless')

  url.searchParams.set(
    'current',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'wind_speed_10m',
      'weather_code',
      'uv_index',
    ].join(','),
  )

  url.searchParams.set(
    'hourly',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'wind_speed_10m',
      'weather_code',
      'precipitation_probability',
      'uv_index',
      'is_day',
    ].join(','),
  )

  url.searchParams.set(
    'daily',
    [
      'temperature_2m_min',
      'temperature_2m_max',
      'weather_code',
      'precipitation_probability_max',
    ].join(','),
  )

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Forecast fetch failed (${res.status})`)

  return (await res.json()) as ForecastResponse
}

export type AirQualityResponse = {
  timezone: string
  hourly?: {
    time?: string[]
    us_aqi?: number[]
    european_aqi?: number[]
    [key: string]: unknown
  }
}

export async function fetchAirQuality(
  latitude: number,
  longitude: number,
): Promise<AirQualityResponse> {
  const url = new URL(OPEN_METEO_AIR_QUALITY_URL)
  url.searchParams.set('latitude', String(latitude))
  url.searchParams.set('longitude', String(longitude))
  url.searchParams.set('timezone', 'auto')
  url.searchParams.set('forecast_days', '1')
  url.searchParams.set('hourly', ['us_aqi', 'european_aqi'].join(','))

  const res = await fetch(url)
  if (!res.ok) throw new Error(`Air quality fetch failed (${res.status})`)

  return (await res.json()) as AirQualityResponse
}

