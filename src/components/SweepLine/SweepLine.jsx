import { useEffect, useRef } from 'react'
import styles from './SweepLine.module.css'

const ROTATION_MS  = 4000   // full 360° in 4 seconds
const ARC_DEGREES  = 90     // trailing phosphor fade arc

export default function SweepLine() {
  const canvasRef = useRef(null)
  const rafRef    = useRef(null)
  const startRef  = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    // Resize canvas to match its CSS size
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
      const elapsed  = ts - startRef.current
      const progress = (elapsed % ROTATION_MS) / ROTATION_MS  // 0→1
      const angleDeg = progress * 360 - 90                     // start from top (north)
      const angleRad = (angleDeg * Math.PI) / 180

      const { width, height } = canvas
      const cx = width  / 2
      const cy = height / 2
      const r  = Math.hypot(cx, cy)   // reach to corner

      ctx.clearRect(0, 0, width, height)

      // Phosphor fade arc (trailing glow behind sweep line)
      const arcStartRad = angleRad - (ARC_DEGREES * Math.PI) / 180
      const grad = ctx.createConicalGradient
        ? null  // fallback below — conical gradient not widely supported
        : null

      // Draw arc as a filled sector with a radial fade
      const steps = 24
      for (let i = 0; i < steps; i++) {
        const t      = i / steps
        const a0     = arcStartRad + t * (ARC_DEGREES * Math.PI) / 180
        const a1     = arcStartRad + (t + 1 / steps) * (ARC_DEGREES * Math.PI) / 180
        const opacity = t * 0.18   // fades from 0 → 0.18 toward the sweep line tip

        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.arc(cx, cy, r, a0, a1)
        ctx.closePath()
        ctx.fillStyle = `rgba(0, 255, 65, ${opacity})`
        ctx.fill()
      }

      // Bright sweep line
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + Math.cos(angleRad) * r, cy + Math.sin(angleRad) * r)

      const lineGrad = ctx.createLinearGradient(
        cx, cy,
        cx + Math.cos(angleRad) * r,
        cy + Math.sin(angleRad) * r
      )
      lineGrad.addColorStop(0,   'rgba(0, 255, 65, 0)')
      lineGrad.addColorStop(0.3, 'rgba(0, 255, 65, 0.4)')
      lineGrad.addColorStop(1,   'rgba(0, 255, 65, 0.9)')

      ctx.strokeStyle = lineGrad
      ctx.lineWidth   = 1.5
      ctx.stroke()

      rafRef.current = requestAnimationFrame(draw)
    }

    rafRef.current = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(rafRef.current)
      ro.disconnect()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      aria-hidden="true"
    />
  )
}
