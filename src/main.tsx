import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import AuroraApp from './AuroraApp'
import { WeatherProvider } from './context/WeatherContext'

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch(() => {
      // Non-fatal: PWA is best-effort.
    })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WeatherProvider>
      <AuroraApp />
    </WeatherProvider>
  </StrictMode>,
)
