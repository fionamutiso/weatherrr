import { useMemo, useState } from 'react'
import { AlertTriangle, ShieldAlert, Zap } from 'lucide-react'
import { useWeather } from '../../context/WeatherContext'
import type { WeatherAlert } from '../../utils/weatherAlerts'

function severityMeta(severity: WeatherAlert['severity']) {
  switch (severity) {
    case 'danger':
      return {
        bg: 'bg-red-500/10',
        border: 'border-red-500/30',
        icon: Zap,
        tone: 'text-red-100',
      }
    case 'warning':
      return {
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/30',
        icon: AlertTriangle,
        tone: 'text-amber-100',
      }
    case 'info':
    default:
      return {
        bg: 'bg-sky-500/10',
        border: 'border-sky-500/30',
        icon: ShieldAlert,
        tone: 'text-sky-100',
      }
  }
}

export function AlertsBanner() {
  const { weather } = useWeather()
  const alerts = weather?.alerts ?? []
  const [open, setOpen] = useState(false)

  const top = useMemo(() => alerts[0] ?? null, [alerts])
  if (!top) return null

  const meta = severityMeta(top.severity)
  const Icon = meta.icon

  return (
    <>
      <section
        className={`mt-1 flex items-start gap-3 rounded-2xl border p-4 backdrop-blur ${meta.bg} ${meta.border}`}
      >
        <Icon className={`mt-0.5 h-5 w-5 ${meta.tone}`} />
        <div className="flex-1">
          <div className="text-sm font-semibold text-white/90">{top.title}</div>
          <div className="mt-1 text-xs text-white/70">{top.description}</div>
        </div>
        {alerts.length > 1 && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10"
          >
            View {alerts.length}
          </button>
        )}
        {alerts.length === 1 && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10"
          >
            Details
          </button>
        )}
      </section>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOpen(false)
          }}
        >
          <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-white/90">Weather Alerts</div>
                <div className="mt-1 text-xs text-white/70">
                  Derived from live conditions when official alerts are unavailable.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10"
              >
                Close
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {alerts.map((a) => {
                const am = severityMeta(a.severity)
                const AI = am.icon
                return (
                  <div
                    key={a.id}
                    className={`rounded-xl border p-3 ${am.bg} ${am.border}`}
                  >
                    <div className="flex items-start gap-3">
                      <AI className={`mt-0.5 h-5 w-5 ${am.tone}`} />
                      <div>
                        <div className="text-sm font-semibold text-white/90">{a.title}</div>
                        <div className="mt-1 text-xs text-white/70">{a.description}</div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

