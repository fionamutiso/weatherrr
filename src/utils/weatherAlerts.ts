export type AlertSeverity = 'info' | 'warning' | 'danger'

export type WeatherAlert = {
  id: string
  title: string
  description: string
  severity: AlertSeverity
}

function makeId() {
  return Math.random().toString(16).slice(2)
}

export function deriveWeatherAlerts(input: {
  weatherCode: number | null | undefined
  windSpeedMps?: number | null
  precipitationProbability?: number | null
}): WeatherAlert[] {
  const code = input.weatherCode ?? -1
  const precipProb = input.precipitationProbability ?? null

  if (code >= 95 && code <= 99) {
    return [
      {
        id: makeId(),
        severity: 'danger',
        title: 'Severe thunderstorm conditions',
        description:
          'Expect lightning activity and heavy downpours. Consider staying indoors if you hear thunder.',
      },
    ]
  }

  if ((code >= 61 && code <= 65) || (code >= 80 && code <= 82)) {
    const p = precipProb != null ? ` (precipitation chance: ${Math.round(precipProb)}%)` : ''
    return [
      {
        id: makeId(),
        severity: 'warning',
        title: 'Rain likely',
        description: `Wet conditions may affect visibility and roads${p}. Drive carefully.`,
      },
    ]
  }

  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
    const p = precipProb != null ? ` (precipitation chance: ${Math.round(precipProb)}%)` : ''
    return [
      {
        id: makeId(),
        severity: 'warning',
        title: 'Snow / wintry mix possible',
        description: `Cold precipitation may impact traction and commute times${p}. Slow down and plan ahead.`,
      },
    ]
  }

  return []
}

