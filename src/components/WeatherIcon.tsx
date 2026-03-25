import type { WeatherConditionKey } from '../utils/weatherMapping'
import {
  Cloud,
  CloudLightning,
  CloudRain,
  Moon,
  Snowflake,
} from 'lucide-react'

export function WeatherIcon({
  conditionKey,
  className,
}: {
  conditionKey: WeatherConditionKey
  className?: string
}) {
  const shared = { className: className ?? 'h-10 w-10' }
  switch (conditionKey) {
    case 'rain':
      return <CloudRain {...shared} />
    case 'snow':
      return <Snowflake {...shared} />
    case 'clear_night':
      return <Moon {...shared} />
    case 'thunderstorm':
      return <CloudLightning {...shared} />
    case 'clouds':
    default:
      return <Cloud {...shared} />
  }
}

