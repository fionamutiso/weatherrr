import { useEffect, useRef, useState } from 'react'
import type { WeatherSnapshot } from '../context/WeatherContext'

type CanvasMode = 'rain' | 'snow' | 'clear_night' | 'clouds' | 'thunderstorm'

function deriveMode(weather: WeatherSnapshot | null): CanvasMode {
  if (!weather) return 'clear_night'
  switch (weather.conditionKey) {
    case 'rain':
      return 'rain'
    case 'snow':
      return 'snow'
    case 'clear_night':
      return 'clear_night'
    case 'thunderstorm':
      return 'thunderstorm'
    case 'clouds':
    default:
      return 'clouds'
  }
}

function getDensityScale() {
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reducedMotion) return 0

  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency ?? 4 : 4
  const nav = navigator as Navigator & { deviceMemory?: number }
  const memGB = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 4

  const coreFactor = Math.min(1, cores / 8)
  const memFactor = Math.min(1, memGB / 8)

  // Screen scale: avoid huge particle counts on large desktops and extra cost on small phones.
  const w = typeof window !== 'undefined' ? window.innerWidth : 1200
  const screenFactor = Math.min(1, Math.max(0.65, w / 900))

  return Math.max(0.15, Math.min(1, 0.5 * coreFactor + 0.5 * memFactor)) * screenFactor
}

type RainDrop = {
  x: number
  y: number
  v: number
  len: number
  width: number
  hitCooldown: number
}

type Ripple = { x: number; y: number; r: number; a: number }

type SnowParticle = { x: number; y: number; z: number; v: number; drift: number; size: number }

type CloudBlob = { x: number; y: number; speed: number; scale: number; opacity: number }

type Lightning = {
  active: boolean
  flashT: number
  nextAt: number
  seed: number
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3)
}

function drawAurora(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, alpha: number) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.globalCompositeOperation = 'screen'

  const bands = 5
  for (let b = 0; b < bands; b++) {
    const phase = t * 0.00022 + b * 1.35
    const yBase = h * (0.22 + b * 0.07)
    const strokeAlpha = 0.06 + b * 0.02
    ctx.strokeStyle = `rgba(56,189,248,${strokeAlpha})`
    ctx.lineWidth = 2 + b * 0.2
    ctx.shadowBlur = 20
    ctx.shadowColor = 'rgba(56,189,248,0.45)'

    ctx.beginPath()
    for (let x = -60; x <= w + 60; x += 10) {
      const n =
        Math.sin(x * 0.008 + phase) * 34 +
        Math.sin(x * 0.016 - phase * 0.8) * 18 +
        Math.sin(x * 0.004 + phase * 1.4) * 12
      const y = yBase + n * (0.7 + b * 0.1)
      if (x === -60) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  // Stars
  const starCount = Math.round(90)
  const tw = t * 0.0012
  for (let i = 0; i < starCount; i++) {
    const x = (i * 97.7) % w
    const y = (i * 53.2) % h
    const a = 0.08 + 0.18 * (0.5 + 0.5 * Math.sin(tw + i))
    ctx.fillStyle = `rgba(255,255,255,${a})`
    ctx.fillRect(x, y, 1, 1)
  }

  ctx.restore()
}

function drawCloud(ctx: CanvasRenderingContext2D, blob: CloudBlob) {
  const { x, y, scale, opacity } = blob
  ctx.save()
  ctx.globalAlpha = opacity
  ctx.fillStyle = 'rgba(255,255,255,0.10)'

  // Simple layered circles "sprite"
  const baseW = 120 * scale
  const baseH = 45 * scale
  ctx.translate(x, y)

  ctx.beginPath()
  ctx.ellipse(-baseW * 0.25, 0, baseW * 0.26, baseH * 0.55, 0, 0, Math.PI * 2)
  ctx.ellipse(0, -baseH * 0.18, baseW * 0.34, baseH * 0.68, 0, 0, Math.PI * 2)
  ctx.ellipse(baseW * 0.22, 0, baseW * 0.25, baseH * 0.58, 0, 0, Math.PI * 2)
  ctx.fill()

  // Soft highlight
  ctx.globalAlpha = opacity * 0.65
  ctx.fillStyle = 'rgba(56,189,248,0.08)'
  ctx.beginPath()
  ctx.ellipse(-baseW * 0.2, -baseH * 0.2, baseW * 0.22, baseH * 0.48, 0, 0, Math.PI * 2)
  ctx.ellipse(baseW * 0.12, -baseH * 0.15, baseW * 0.18, baseH * 0.4, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

function drawLightning(ctx: CanvasRenderingContext2D, w: number, h: number, l: Lightning) {
  if (!l.active) return

  const progress = Math.min(1, l.flashT / 160)
  const a = (1 - progress) * 0.85

  ctx.save()
  ctx.globalCompositeOperation = 'screen'

  const x0 = (l.seed * 997) % w
  const y0 = h * (0.15 + ((l.seed * 17) % 10) / 100)
  const groundY = h * 0.85

  const steps = 10
  ctx.lineWidth = 2
  ctx.strokeStyle = `rgba(220, 248, 255, ${a})`
  ctx.shadowBlur = 22
  ctx.shadowColor = `rgba(56, 189, 248, ${a})`

  ctx.beginPath()
  ctx.moveTo(x0, y0)
  let x = x0
  let y = y0
  for (let i = 0; i < steps; i++) {
    const seg = (groundY - y0) / steps
    y += seg * (0.75 + ((l.seed + i) % 10) / 20)
    const spread = 70 + i * 8
    x += ((l.seed * (i + 3)) % 2 === 0 ? -1 : 1) * (spread * Math.random())
    ctx.lineTo(x, y)
  }
  ctx.stroke()

  // Secondary branches
  ctx.lineWidth = 1.2
  ctx.shadowBlur = 18
  for (let b = 0; b < 2; b++) {
    const branchA = a * (0.65 - b * 0.15)
    ctx.strokeStyle = `rgba(255,255,255,${branchA})`
    ctx.beginPath()
    const bx = x0 + (b === 0 ? -60 : 55)
    ctx.moveTo(bx, y0 + 20)
    let bx2 = bx
    let by2 = y0 + 20
    for (let i = 0; i < 6; i++) {
      by2 += (groundY - y0) / 9
      bx2 += (Math.random() - 0.5) * (80 - i * 6)
      ctx.lineTo(bx2, by2)
    }
    ctx.stroke()
  }

  ctx.restore()
}

export function WeatherCanvasAnimated({ weather }: { weather: WeatherSnapshot | null }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const [scale] = useState(() => getDensityScale())

  const mode = deriveMode(weather)
  const windKph = weather?.windSpeedKph ?? 0

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    let paused = document.hidden
    const onVisibility = () => {
      paused = document.hidden
    }
    document.addEventListener('visibilitychange', onVisibility)

    // Mode-specific state
    const rainDrops: RainDrop[] = []
    const ripples: Ripple[] = []
    const snow: SnowParticle[] = []
    const clouds: CloudBlob[] = []
    const lightning: Lightning = { active: false, flashT: 0, nextAt: performance.now() + 1000, seed: 0.123 }

    const transitionStart = performance.now()
    const transitionMs = 650

    const init = () => {
      rainDrops.length = 0
      ripples.length = 0
      snow.length = 0
      clouds.length = 0
      lightning.active = false
      lightning.flashT = 0
      lightning.nextAt = performance.now() + 900 + Math.random() * 1600
      lightning.seed = Math.random()

      const s = scale
      const wind = (windKph / 120) * (0.15 + s * 0.85)
      const w = window.innerWidth
      const h = window.innerHeight

      if (mode === 'rain' || mode === 'thunderstorm') {
        const count = Math.round((420 + w * 0.08) * (s || 0))
        const groundY = h * 0.86
        for (let i = 0; i < count; i++) {
          rainDrops.push({
            x: Math.random() * w,
            y: Math.random() * h,
            v: (900 + Math.random() * 1200) * (0.35 + s),
            len: 10 + Math.random() * 22,
            width: 0.8 + Math.random() * 0.9,
            hitCooldown: groundY,
          })
        }
        // ripples start empty
      }

      if (mode === 'snow') {
        const count = Math.round((260 + w * 0.05) * (0.3 + s))
        for (let i = 0; i < count; i++) {
          const z = Math.random() // depth 0..1
          snow.push({
            x: Math.random() * w,
            y: Math.random() * h,
            z,
            v: (20 + Math.random() * 40) * (0.15 + z) * (0.25 + s * 0.9),
            drift: (Math.random() - 0.5) * (18 + z * 30) * (0.15 + s),
            size: (0.6 + Math.random() * 1.9) * (0.35 + z) * (0.55 + s * 0.7),
          })
        }
      }

      if (mode === 'clouds') {
        const layers = 3
        for (let layer = 0; layer < layers; layer++) {
          const baseY = h * (0.25 + layer * 0.18)
          const speed = (14 + layer * 10) * (0.25 + (1 - layer) * 0.35) * (0.6 + s)
          const count = Math.round((6 + w / 240) * (0.4 + s))
          for (let i = 0; i < count; i++) {
            clouds.push({
              x: Math.random() * w,
              y: baseY + (Math.random() - 0.5) * 18,
              speed,
              scale: 0.55 + Math.random() * 0.65,
              opacity: 0.08 + Math.random() * 0.08,
            })
          }
        }
      }

      if (mode === 'thunderstorm') {
        // Lightning uses the rain arrays above.
      }
      void wind
    }

    init()

    const drawBackground = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      ctx.clearRect(0, 0, w, h)

      const night = weather?.isDay == null ? true : !weather.isDay

      // Solid-color background (no gradients).
      ctx.fillStyle = 'rgba(2, 6, 23, 0.98)'
      ctx.fillRect(0, 0, w, h)

      if (night) {
        ctx.fillStyle = 'rgba(168,85,247,0.20)'
        ctx.fillRect(0, 0, w, h * 0.58)
        ctx.fillStyle = 'rgba(56,189,248,0.10)'
        ctx.fillRect(0, h * 0.10, w, h * 0.65)
      } else {
        ctx.fillStyle = 'rgba(59,130,246,0.14)'
        ctx.fillRect(0, 0, w, h * 0.58)
        ctx.fillStyle = 'rgba(99,102,241,0.08)'
        ctx.fillRect(0, h * 0.18, w, h * 0.65)
      }

      // Subtle vignette-like darkening without gradients.
      ctx.fillStyle = 'rgba(0,0,0,0.35)'
      ctx.fillRect(0, 0, w, h * 0.22)
      ctx.fillRect(0, h * 0.78, w, h * 0.22)
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      ctx.fillRect(0, 0, w * 0.12, h)
      ctx.fillRect(w * 0.88, 0, w * 0.12, h)
    }

    const drawStaticFallback = () => {
      // One-time draw: keeps it premium even if we can’t animate.
      drawBackground()
      ctx.save()
      ctx.globalAlpha = 0.7
      if (mode === 'clear_night') {
        drawAurora(ctx, window.innerWidth, window.innerHeight, performance.now(), 0.35)
      }
      ctx.restore()
    }

    const shouldAnimate = scale > 0.25
    if (!shouldAnimate) {
      drawStaticFallback()
      return () => {
        window.removeEventListener('resize', resize)
        document.removeEventListener('visibilitychange', onVisibility)
      }
    }

    const loop = (t: number) => {
      if (paused) {
        rafRef.current = requestAnimationFrame(loop)
        return
      }

      const elapsed = t - transitionStart
      const a = Math.min(1, Math.max(0, elapsed / transitionMs))
      const alpha = easeOutCubic(a)

      drawBackground()

      const w = window.innerWidth
      const h = window.innerHeight
      const wind = (windKph / 120) * 38 * (0.25 + scale)
      const dt = 16.7 // fixed-ish to keep stable motion

      if (mode === 'rain' || mode === 'thunderstorm') {
        const groundY = h * 0.86
        // Raindrops
        for (let i = 0; i < rainDrops.length; i++) {
          const d = rainDrops[i]
          d.y += (d.v * dt) / 1000
          d.x += (wind * dt) / 1000 * 0.03

          if (d.y > groundY + 8) {
            // Ripple on "impact"
            if (ripples.length < 160 && Math.random() < 0.85) {
              ripples.push({ x: d.x, y: groundY + (Math.random() - 0.5) * 3, r: 0, a: 0.55 })
            }
            d.x = Math.random() * w
            d.y = -Math.random() * h * 0.15
          }

          ctx.strokeStyle = `rgba(160, 216, 255, ${0.16 * (0.4 + scale)})`
          ctx.lineWidth = d.width
          ctx.beginPath()
          ctx.moveTo(d.x, d.y)
          ctx.lineTo(d.x - wind * 0.02, d.y + d.len)
          ctx.stroke()
        }

        // Ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const r = ripples[i]
          r.r += dt * (0.6 + scale)
          r.a -= dt * 0.0018
          if (r.a <= 0) {
            ripples.splice(i, 1)
            continue
          }
          ctx.beginPath()
          ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(56,189,248,${Math.max(0, r.a)})`
          ctx.lineWidth = 1
          ctx.stroke()
        }

        // Wet haze glow
        ctx.save()
        ctx.globalAlpha = 0.12 * alpha
        ctx.fillStyle = 'rgba(56,189,248,0.35)'
        ctx.fillRect(0, groundY - 40, w, h - groundY + 40)
        ctx.restore()
      }

      if (mode === 'snow') {
        for (let i = 0; i < snow.length; i++) {
          const p = snow[i]
          p.y += (p.v * dt) / 1000
          p.x += (p.drift * dt) / 1000 + Math.sin(t * 0.001 + p.z * 10) * 0.15

          if (p.y > h + 20) {
            p.y = -10 - Math.random() * h * 0.08
            p.x = Math.random() * w
            p.z = Math.random()
            p.v = (20 + Math.random() * 40) * (0.15 + p.z) * (0.25 + scale * 0.9)
            p.drift = (Math.random() - 0.5) * (18 + p.z * 30) * (0.15 + scale)
            p.size = (0.6 + Math.random() * 1.9) * (0.35 + p.z) * (0.55 + scale * 0.7)
          }

          const aSnow = (0.18 + p.z * 0.45) * alpha
          ctx.fillStyle = `rgba(230, 250, 255, ${aSnow})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      if (mode === 'clouds') {
        for (let i = 0; i < clouds.length; i++) {
          const c = clouds[i]
          c.x -= (c.speed * dt) / 1000
          if (c.x < -220) {
            c.x = w + 220 + Math.random() * 160
            c.y += (Math.random() - 0.5) * 22
            c.scale = 0.55 + Math.random() * 0.65
            c.opacity = 0.07 + Math.random() * 0.09
          }
          drawCloud(ctx, c)
        }

        // Additional parallax glow
        ctx.save()
        ctx.globalAlpha = 0.08 * alpha
        ctx.fillStyle = 'rgba(168,85,247,0.35)'
        const glowY = h * 0.25 + Math.sin(t * 0.0003) * 22
        ctx.beginPath()
        ctx.ellipse(w * 0.5, glowY, w * 0.35, 60, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      if (mode === 'clear_night') {
        drawAurora(ctx, w, h, t, 0.95 * alpha)
        // Light fog bands
        ctx.save()
        ctx.globalAlpha = 0.05 * alpha
        ctx.fillStyle = 'rgba(56,189,248,0.25)'
        ctx.fillRect(0, h * 0.35, w, h * 0.65)
        ctx.fillStyle = 'rgba(168,85,247,0.10)'
        ctx.fillRect(0, h * 0.55, w, h * 0.45)
        ctx.restore()
      }

      if (mode === 'thunderstorm') {
        // Lightning schedule
        if (!lightning.active && t >= lightning.nextAt) {
          lightning.active = true
          lightning.flashT = 0
          lightning.nextAt = t + 900 + Math.random() * 2800
        }

        if (lightning.active) {
          lightning.flashT += 16.7
          if (lightning.flashT > 160) lightning.active = false
        }

        // Global flash overlay
        if (lightning.active) {
          const flash = Math.max(0, 1 - lightning.flashT / 160)
          ctx.save()
          ctx.globalCompositeOperation = 'screen'
          ctx.fillStyle = `rgba(255,255,255,${0.06 + flash * 0.10})`
          ctx.fillRect(0, 0, w, h)
          ctx.restore()
          drawLightning(ctx, w, h, lightning)
        }
      }

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('resize', resize)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [mode, scale, windKph, weather?.isDay])

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 -z-10"
      aria-hidden="true"
      data-mode={mode}
    />
  )
}

