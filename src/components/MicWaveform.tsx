import { useEffect, useRef } from 'react'

interface MicWaveformProps {
  active: boolean
  color?: string
  width?: number
  height?: number
  bars?: number
}

/**
 * Real-time microphone waveform powered by Web Audio API AnalyserNode.
 * Designed to live right inside the center mic button and crossfade cleanly.
 */
export function MicWaveform({
  active,
  color = '#e08a3c',
  width = 68,
  height = 36,
  bars = 12,
}: MicWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const drawBars = (values: number[]) => {
      ctx.clearRect(0, 0, width, height)
      const count = values.length
      const gap = 2.5
      const barWidth = (width - gap * (count - 1)) / count
      const midY = height / 2

      ctx.fillStyle = color
      for (let i = 0; i < count; i++) {
        const amp = Math.max(0.12, Math.min(1, values[i]))
        const barH = Math.max(4, amp * (height - 6))
        const x = i * (barWidth + gap)
        const y = midY - barH / 2
        const r = Math.min(barWidth / 2, 2)

        ctx.beginPath()
        ctx.roundRect(x, y, barWidth, barH, r)
        ctx.fill()
      }
    }

    if (!active) {
      drawBars(new Array<number>(bars).fill(0.14))
      return
    }

    let rafId = 0
    let stream: MediaStream | null = null
    let audioCtx: AudioContext | null = null
    let cancelled = false

    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) return
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }

        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext
        if (!AudioContextClass) return

        audioCtx = new AudioContextClass()
        const source = audioCtx.createMediaStreamSource(stream)
        const analyser = audioCtx.createAnalyser()
        analyser.fftSize = 128
        analyser.smoothingTimeConstant = 0.7
        source.connect(analyser)

        const data = new Uint8Array(analyser.frequencyBinCount)
        const smoothed = new Array<number>(bars).fill(0.14)

        const render = () => {
          if (cancelled) return
          analyser.getByteFrequencyData(data)

          for (let i = 0; i < bars; i++) {
            const distFromCenter = Math.abs(i - (bars - 1) / 2)
            const binIdx = Math.min(
              data.length - 1,
              Math.floor((distFromCenter / (bars / 2)) * 18) + 1,
            )
            const raw = data[binIdx] / 255
            const boosted = Math.pow(raw, 0.85) * 1.2
            smoothed[i] = smoothed[i] * 0.52 + boosted * 0.48
          }

          drawBars(smoothed)
          rafId = window.requestAnimationFrame(render)
        }

        render()
      } catch {
        drawBars(new Array<number>(bars).fill(0.18))
      }
    }

    drawBars(new Array<number>(bars).fill(0.14))
    void start()

    return () => {
      cancelled = true
      if (rafId) window.cancelAnimationFrame(rafId)
      if (stream) {
        stream.getTracks().forEach((t) => t.stop())
      }
      if (audioCtx) {
        audioCtx.close().catch(() => {})
      }
    }
  }, [active, color, width, height, bars])

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      aria-hidden="true"
      className="block"
    />
  )
}
