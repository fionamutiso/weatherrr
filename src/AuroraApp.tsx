import { WeatherCanvasAnimated } from './components/WeatherCanvasAnimated'
import { AlertsBanner } from './components/alerts/AlertsBanner'
import { AirQualityUvCard } from './components/AirQualityUvCard'
import { CurrentWeatherCard } from './components/CurrentWeatherCard'
import { Forecast7Day } from './components/Forecast7Day'
import { Header } from './components/Header'
import { HourlyGraph } from './components/HourlyGraph'
import { useWeather } from './context/WeatherContext'

export default function AuroraApp() {
  const { weather, loading, error } = useWeather()

  return (
    <div className="relative min-h-screen overflow-hidden">
      <WeatherCanvasAnimated weather={weather} />
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-10 pt-6">
        <Header />

        {loading && (
          <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/80 backdrop-blur">
            Loading weather...
          </div>
        )}

        {error && !loading && (
          <div className="mt-6 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-100 backdrop-blur">
            {error}
          </div>
        )}

        {!weather || loading ? null : (
          <>
            <AlertsBanner />

            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-1">
                <CurrentWeatherCard />
              </div>
              <div className="lg:col-span-2">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                  <h2 className="mb-3 text-sm font-medium text-white/80">
                    Temperature (Next 24h)
                  </h2>
                  <HourlyGraph />
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-1">
                <AirQualityUvCard />
              </div>
              <div className="lg:col-span-2">
                <Forecast7Day />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

