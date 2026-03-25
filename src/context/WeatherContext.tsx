/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  fetchAirQuality,
  fetchForecast,
  geocodeCity,
  reverseGeocode,
} from '../utils/openMeteo'
import type { AirQualityResponse, ForecastResponse } from '../utils/openMeteo'
import { deriveWeatherAlerts, type WeatherAlert } from '../utils/weatherAlerts'
import { mapWeatherCodeToCondition, type WeatherConditionKey } from '../utils/weatherMapping'
import { fetchOpenWeatherAlerts } from '../utils/openWeatherAlerts'

export type LocationInfo = {
  name: string
  latitude: number
  longitude: number
  country?: string
  admin1?: string
}

export type HourlyPoint = {
  time: string
  temperatureC: number | null
  weatherCode: number | null
  precipitationProbability: number | null
  uvIndex: number | null
  isDay: boolean | null
}

export type DailyPoint = {
  time: string
  minTempC: number | null
  maxTempC: number | null
  weatherCode: number | null
  maxPrecipitationProbability: number | null
}

export type AirQuality = {
  usAqi: number | null
  europeanAqi: number | null
}

export type WeatherSnapshot = {
  timezone: string
  location: LocationInfo
  currentTemperatureC: number | null
  currentWeatherCode: number | null
  windSpeedKph: number | null
  humidityPercent: number | null
  uvIndex: number | null
  isDay: boolean | null

  conditionKey: WeatherConditionKey
  conditionLabel: string
  conditionShort: string

  hourly: HourlyPoint[]
  daily: DailyPoint[]
  airQuality: AirQuality | null
  alerts: WeatherAlert[]
}

type WeatherContextValue = {
  location: LocationInfo | null
  weather: WeatherSnapshot | null
  loading: boolean
  error: string | null
  lastUpdatedAt: number | null

  searchCity: (cityName: string) => Promise<void>
  getDeviceLocation: () => Promise<void>
}

const WeatherContext = createContext<WeatherContextValue | null>(null)

const LS_LAST_LOCATION = 'auroraWeather:lastLocation'

function safeParseJSON<T>(value: string | null): T | null {
  if (!value) return null
  try {
    return JSON.parse(value) as T
  } catch {
    return null
  }
}

function kmhFromMps(mps: number | null): number | null {
  if (mps == null) return null
  return Math.round(mps * 3.6)
}

function nearestIndexByTime(targetTime: string | null, series: string[]): number {
  if (!targetTime || series.length === 0) return 0
  const t = new Date(targetTime).getTime()
  if (!Number.isFinite(t)) return 0

  let bestIdx = 0
  let bestDiff = Number.POSITIVE_INFINITY
  for (let i = 0; i < series.length; i++) {
    const s = new Date(series[i]).getTime()
    if (!Number.isFinite(s)) continue
    const diff = Math.abs(s - t)
    if (diff < bestDiff) {
      bestDiff = diff
      bestIdx = i
    }
  }
  return bestIdx
}

export function WeatherProvider({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useState<LocationInfo | null>(null)
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(null)

  const abortRef = useRef<{ aborted: boolean }>({ aborted: false })

  // Cached location on mount
  useEffect(() => {
    const cachedLocation = safeParseJSON<LocationInfo>(
      localStorage.getItem(LS_LAST_LOCATION),
    )
    if (cachedLocation?.latitude && cachedLocation?.longitude) {
      setLocation(cachedLocation)
      void (async () => {
        await loadWeather(cachedLocation)
      })()
    } else {
      void getDeviceLocation()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const loadWeather = useCallback(
    async (loc: LocationInfo) => {
      abortRef.current.aborted = false
      setLoading(true)
      setError(null)

      try {
        const [forecast, air] = await Promise.all([
          fetchForecast(loc.latitude, loc.longitude),
          fetchAirQuality(loc.latitude, loc.longitude),
        ])
        if (abortRef.current.aborted) return

        const hourly = buildHourlyPoints(forecast)
        const daily = buildDailyPoints(forecast)

        const currentTime = forecast?.current?.time ?? null
        const idx = nearestIndexByTime(currentTime, hourly.map((p) => p.time))
        const currentHourly = hourly[idx] ?? null

        const isDay = currentHourly?.isDay ?? null
        const weatherCode = (forecast?.current?.weather_code ??
          currentHourly?.weatherCode ??
          null) as number | null

        const condition = mapWeatherCodeToCondition(weatherCode, { isNight: !isDay })

        const tempC = forecast?.current?.temperature_2m ?? null
        const humidity = forecast?.current?.relative_humidity_2m ?? null
        const windMps = forecast?.current?.wind_speed_10m ?? null
        const windKph = kmhFromMps(typeof windMps === 'number' ? windMps : null)
        const uvIndex = forecast?.current?.uv_index ?? null

        const airQuality = buildAirQuality(air, currentTime ?? null)

        let alerts = deriveWeatherAlerts({
          weatherCode,
          windSpeedMps: typeof windMps === 'number' ? windMps : null,
          precipitationProbability: currentHourly?.precipitationProbability ?? null,
        })

        const openWeatherApiKey = import.meta.env.VITE_OPENWEATHER_API_KEY
        if (typeof openWeatherApiKey === 'string' && openWeatherApiKey.length > 0) {
          try {
            const official = await fetchOpenWeatherAlerts({
              latitude: loc.latitude,
              longitude: loc.longitude,
              apiKey: openWeatherApiKey,
            })
            if (official.length > 0) alerts = official
          } catch {
            // Fallback to derived alerts
          }
        }

        const snapshot: WeatherSnapshot = {
          timezone: forecast.timezone ?? 'auto',
          location: loc,
          currentTemperatureC: typeof tempC === 'number' ? tempC : null,
          currentWeatherCode: typeof weatherCode === 'number' ? weatherCode : null,
          windSpeedKph: typeof windKph === 'number' ? windKph : null,
          humidityPercent: typeof humidity === 'number' ? humidity : null,
          uvIndex: typeof uvIndex === 'number' ? uvIndex : null,
          isDay,

          conditionKey: condition.key,
          conditionLabel: condition.label,
          conditionShort: condition.short,

          hourly,
          daily,
          airQuality,
          alerts,
        }

        setWeather(snapshot)
        setLastUpdatedAt(Date.now())
      } catch (e) {
        if (abortRef.current.aborted) return
        setError(e instanceof Error ? e.message : 'Failed to load weather')
      } finally {
        if (!abortRef.current.aborted) setLoading(false)
      }
    },
    [],
  )

  const reverseResolveLocationName = useCallback(
    async (lat: number, lon: number) => {
      const res = await reverseGeocode(lat, lon)
      const name = res.name
      return { name, country: res.country, admin1: res.admin1 }
    },
    [],
  )

  const getDeviceLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in this browser.')
      return
    }

    setLoading(true)
    setError(null)
    abortRef.current.aborted = false

    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15_000,
          maximumAge: 60_000,
        })
      })

      const lat = pos.coords.latitude
      const lon = pos.coords.longitude
      const nameParts = await reverseResolveLocationName(lat, lon)
      const loc: LocationInfo = {
        name: nameParts.name,
        latitude: lat,
        longitude: lon,
        country: nameParts.country,
        admin1: nameParts.admin1,
      }

      setLocation(loc)
      localStorage.setItem(LS_LAST_LOCATION, JSON.stringify(loc))
      await loadWeather(loc)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to get location')
      setLoading(false)
    }
  }, [loadWeather, reverseResolveLocationName])

  const searchCity = useCallback(
    async (cityName: string) => {
      const trimmed = cityName.trim()
      if (!trimmed) return

      setLoading(true)
      setError(null)
      abortRef.current.aborted = false

      try {
        const geo = await geocodeCity(trimmed)
        const loc: LocationInfo = {
          name: geo.name,
          latitude: geo.latitude,
          longitude: geo.longitude,
          country: geo.country,
          admin1: geo.admin1,
        }
        setLocation(loc)
        localStorage.setItem(LS_LAST_LOCATION, JSON.stringify(loc))
        await loadWeather(loc)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'City search failed')
        setLoading(false)
      }
    },
    [loadWeather],
  )

  const value = useMemo<WeatherContextValue>(
    () => ({
      location,
      weather,
      loading,
      error,
      lastUpdatedAt,
      searchCity,
      getDeviceLocation,
    }),
    [
      error,
      lastUpdatedAt,
      location,
      loading,
      searchCity,
      getDeviceLocation,
      weather,
    ],
  )

  return <WeatherContext.Provider value={value}>{children}</WeatherContext.Provider>
}

function buildHourlyPoints(forecast: ForecastResponse): HourlyPoint[] {
  const hourly = forecast?.hourly
  if (!hourly?.time) return []

  const len = hourly.time.length
  const points: HourlyPoint[] = []
  for (let i = 0; i < len; i++) {
    const time = hourly.time[i] ?? ''
    const temperatureC =
      typeof hourly.temperature_2m?.[i] === 'number' ? hourly.temperature_2m[i] : null
    const weatherCode =
      typeof hourly.weather_code?.[i] === 'number' ? hourly.weather_code[i] : null
    const precipitationProbability =
      typeof hourly.precipitation_probability?.[i] === 'number'
        ? hourly.precipitation_probability[i]
        : null
    const uvIndex = typeof hourly.uv_index?.[i] === 'number' ? hourly.uv_index[i] : null
    const isDay =
      typeof hourly.is_day?.[i] === 'number' ? hourly.is_day[i] === 1 : null

    points.push({
      time,
      temperatureC,
      weatherCode,
      precipitationProbability,
      uvIndex,
      isDay,
    })
  }
  return points
}

function buildDailyPoints(forecast: ForecastResponse): DailyPoint[] {
  const daily = forecast?.daily
  if (!daily?.time) return []

  const len = daily.time.length
  const points: DailyPoint[] = []
  for (let i = 0; i < len; i++) {
    const time = daily.time[i] ?? ''
    const minTempC = typeof daily.temperature_2m_min?.[i] === 'number' ? daily.temperature_2m_min[i] : null
    const maxTempC = typeof daily.temperature_2m_max?.[i] === 'number' ? daily.temperature_2m_max[i] : null
    const weatherCode =
      typeof daily.weather_code?.[i] === 'number' ? daily.weather_code[i] : null
    const maxPrecipitationProbability =
      typeof daily.precipitation_probability_max?.[i] === 'number'
        ? daily.precipitation_probability_max[i]
        : null

    points.push({
      time,
      minTempC,
      maxTempC,
      weatherCode,
      maxPrecipitationProbability,
    })
  }
  return points
}

function buildAirQuality(
  airQuality: AirQualityResponse,
  currentTime: string | null,
): AirQuality | null {
  const hourly = airQuality?.hourly
  if (!hourly?.time || (!hourly.us_aqi && !hourly.european_aqi)) return null

  const seriesTime: string[] = hourly.time
  const idx = nearestIndexByTime(currentTime, seriesTime)

  const usAqi = typeof hourly.us_aqi?.[idx] === 'number' ? hourly.us_aqi[idx] : null
  const europeanAqi =
    typeof hourly.european_aqi?.[idx] === 'number' ? hourly.european_aqi[idx] : null

  return { usAqi, europeanAqi }
}

export function useWeather() {
  const ctx = useContext(WeatherContext)
  if (!ctx) throw new Error('useWeather must be used within WeatherProvider')
  return ctx
}

