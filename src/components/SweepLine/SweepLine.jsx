import { useEffect, useRef } from 'react'
import useRadarStore from '../../store/radarStore'
import styles from './SweepLine.module.css'

const ROTATION_MS = 4000   // full 360° in 4 seconds
const ARC_DEGREES = 90     // trailing phosphor fade arc

export default function SweepLine({ mapRef }) {
  const canvasRef   = useRef(null)
  const rafRef      = useRef(null)
  const startRef    = useRef(null)
  const regionRef   = useRef(null)
  const drawRef     = useRef(null)   // stable ref to the draw fn across effects

  const selectedRegion = useRadarStore((s) => s.selectedRegion)
  const lastUpdated    = useRadarStore((s) => s.lastUpdated)

  useEffect(() => {
    regionRef.current = selectedRegion
  }, [selectedRegion])

  // Canvas setup — runs once
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    function resize() {
      const { width, height } = canvas.getBoundingClientRect()
      canvas.width  = Math.round(width)
      canvas.height = Math.round(height)
    }

    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()

    function draw(ts) {
      if (!startRef.current) startRef.current = ts
      const elapsed = ts - startRef.current

      // One full rotation then stop — clear canvas and bail
      if (elapsed > ROTATION_MS) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        return
      }

      const progress = elapsed / ROTATION_MS        // 0 → 1
      const angleDeg = progress * 360 - 90          // start from north
      const angleRad = (angleDeg * Math.PI) / 180

      const { width, height } = canvas

      // ── Resolve sweep origin ──────────────────────────────────
      let cx = width  / 2
      let cy = height / 2

      const map    = mapRef?.current?.current
      const region = regionRef.current
      if (map && region) {
        try {
          const pt = map.project(region.center)
          cx = pt.x
          cy = pt.y
        } catch { /* map not yet loaded — use canvas center */ }
      }

      const r = Math.hypot(
        Math.max(cx, width  - cx),
        Math.max(cy, height - cy)
      )

      ctx.clearRect(0, 0, width, height)

      // ── Phosphor fade arc (trailing glow) ─────────────────────
      const arcStartRad = angleRad - (ARC_DEGREES * Math.PI) / 180
      const steps = 24
      for (let i = 0; i < steps; i++) {
        const t       = i / steps
        const a0      = arcStartRad + t * (ARC_DEGREES * Math.PI) / 180
        const a1      = arcStartRad + (t + 1 / steps) * (ARC_DEGREES * Math.PI) / 180
        const opacity = t * 0.18

        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.arc(cx, cy, r, a0, a1)
        ctx.closePath()
        ctx.fillStyle = `rgba(0, 255, 65, ${opacity})`
        ctx.fill()
      }

      // ── Bright sweep line ─────────────────────────────────────
      const tipX = cx + Math.cos(angleRad) * r
      const tipY = cy + Math.sin(angleRad) * r

      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(tipX, tipY)

      const lineGrad = ctx.createLinearGradient(cx, cy, tipX, tipY)
      lineGrad.addColorStop(0,   'rgba(0, 255, 65, 0)')
      lineGrad.addColorStop(0.3, 'rgba(0, 255, 65, 0.4)')
      lineGrad.addColorStop(1,   'rgba(0, 255, 65, 0.9)')

      ctx.strokeStyle = lineGrad
      ctx.lineWidth   = 1.5
      ctx.stroke()

      rafRef.current = requestAnimationFrame(draw)
    }

    drawRef.current = draw

    return () => {
      cancelAnimationFrame(rafRef.current)
      ro.disconnect()
    }
  }, [mapRef])

  // Trigger one sweep each time new data arrives
  useEffect(() => {
    if (!lastUpdated || !drawRef.current) return
    startRef.current = null   // reset animation clock
    cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(drawRef.current)
  }, [lastUpdated])

  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      aria-hidden="true"
    />
  )
}
