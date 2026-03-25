export type WeatherConditionKey =
  | 'clear_night'
  | 'rain'
  | 'snow'
  | 'clouds'
  | 'thunderstorm'

export type WeatherCondition = {
  key: WeatherConditionKey
  label: string
  short: string
}

// Open-Meteo weather_code mapping follows the WMO-inspired code system:
// https://open-meteo.com/en/docs (weather_code section)
export function mapWeatherCodeToCondition(
  weatherCode: number | null | undefined,
  opts?: { isNight?: boolean },
): WeatherCondition {
  const code = weatherCode ?? -1
  const isNight = Boolean(opts?.isNight)

  // Thunderstorm
  if (code >= 95 && code <= 99) {
    return { key: 'thunderstorm', label: 'Thunderstorm', short: 'Storm' }
  }

  // Snow
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
    return { key: 'snow', label: 'Snow', short: 'Snow' }
  }

  // Rain / Drizzle
  if (
    (code >= 61 && code <= 65) ||
    (code >= 80 && code <= 82) ||
    (code >= 51 && code <= 57)
  ) {
    return { key: 'rain', label: 'Rain', short: 'Rain' }
  }

  // Clouds / Overcast / Fog
  if (code === 0 || code === 1 || code === 2 || code === 3) {
    if (code === 0 || code === 1 || code === 2) {
      return isNight
        ? { key: 'clear_night', label: 'Clear Night', short: 'Aurora' }
        : { key: 'clouds', label: 'Clear Skies', short: 'Clear' }
    }
    return { key: 'clouds', label: 'Clouds', short: 'Clouds' }
  }

  // Fallback buckets
  if (code >= 45 && code <= 48) return { key: 'clouds', label: 'Fog', short: 'Fog' }
  return { key: 'clouds', label: 'Cloudy', short: 'Clouds' }
}

export function weatherModeToGradientKey(
  key: WeatherConditionKey,
): string {
  switch (key) {
    case 'rain':
      return 'from-sky-500/20 via-indigo-500/10 to-blue-900/60'
    case 'snow':
      return 'from-slate-200/20 via-cyan-400/10 to-indigo-900/60'
    case 'clear_night':
      return 'from-fuchsia-500/25 via-cyan-500/10 to-indigo-950/70'
    case 'thunderstorm':
      return 'from-indigo-500/25 via-fuchsia-500/10 to-slate-950/70'
    case 'clouds':
    default:
      return 'from-indigo-500/20 via-blue-500/10 to-slate-950/65'
  }
}

