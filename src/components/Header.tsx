import { useMemo, useState, type FormEvent } from 'react'
import { Search } from 'lucide-react'
import { useWeather } from '../context/WeatherContext'

export function Header() {
  const { location, searchCity, loading } = useWeather()
  const [query, setQuery] = useState('')

  const locationLabel = useMemo(() => {
    if (!location) return 'Your location'
    return [location.name, location.admin1, location.country].filter(Boolean).join(', ')
  }, [location])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    await searchCity(query)
    setQuery('')
  }

  return (
    <header className="relative">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-xs font-medium tracking-wide text-white/60">
            Aurora — Weather
          </div>
          <h1 className="mt-1 text-2xl font-semibold text-white">
            {locationLabel}
          </h1>
          <div className="mt-1 text-sm text-white/60">
            Real-time ambience from live weather data
          </div>
        </div>

        <form
          className="flex w-full items-center gap-2 rounded-2xl border border-white/10 bg-white/5 p-2 backdrop-blur"
          onSubmit={onSubmit}
        >
          <div className="flex items-center gap-2 pl-1">
            <Search className="h-5 w-5 text-white/60" />
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city (e.g. Berlin)"
            className="w-full bg-transparent px-1 py-2 text-sm text-white placeholder:text-white/40 outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-white/10 px-3 py-2 text-sm font-medium text-white/90 transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? '...' : 'Search'}
          </button>
        </form>
      </div>
    </header>
  )
}

