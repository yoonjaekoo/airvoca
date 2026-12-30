import { useEffect, useRef } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { type GoosePose, type GooseSize, useGooseStore } from '../store/useGooseStore'

const SIZE_PRESETS: Record<GooseSize, { label: string; className: string }> = {
  sm: { label: 'S', className: 'h-[112px] w-[106px]' },
  md: { label: 'M', className: 'h-[160px] w-[152px]' },
  lg: { label: 'L', className: 'h-[224px] w-[212px]' },
}

interface PoseParams {
  n1Ang: number
  n1Len: number
  n2Ang: number
  n2Len: number
  n3Ang: number
  n3Len: number
  headTilt: number
  headScale: number
  billPitch: number
  jawDrop: number
  upperLift: number
  upperLid: number
  lowerLid: number
  browPress: number
  smileAmt: number
  glareAmt: number
  turnX: number
  breathAmp: number
}

const POSES: Record<GoosePose, PoseParams> = {
  neutral: {
    n1Ang: -1.585, n1Len: 92,
    n2Ang: -1.555, n2Len: 90,
    n3Ang: -1.572, n3Len: 80,
    headTilt: 0.0,
    headScale: 1.0,
    billPitch: 0.0,
    jawDrop: 0.0,
    upperLift: 0.0,
    upperLid: 0.04,
    lowerLid: 0.02,
    browPress: 0.0,
    smileAmt: 0.0,
    glareAmt: 0.0,
    turnX: 0.0,
    breathAmp: 2.2,
  },
  talk: {
    n1Ang: -1.565, n1Len: 94,
    n2Ang: -1.575, n2Len: 92,
    n3Ang: -1.565, n3Len: 82,
    headTilt: 0.025,
    headScale: 1.02,
    billPitch: -0.05,
    jawDrop: 0.78,
    upperLift: 0.14,
    upperLid: 0.02,
    lowerLid: 0.05,
    browPress: 0.0,
    smileAmt: 0.12,
    glareAmt: 0.0,
    turnX: 0.05,
    breathAmp: 2.8,
  },
  happy: {
    n1Ang: -1.555, n1Len: 98,
    n2Ang: -1.575, n2Len: 96,
    n3Ang: -1.565, n3Len: 84,
    headTilt: 0.075,
    headScale: 1.04,
    billPitch: -0.09,
    jawDrop: 0.74,
    upperLift: 0.14,
    upperLid: 0.04,
    lowerLid: 0.44,
    browPress: 0.0,
    smileAmt: 1.0,
    glareAmt: 0.0,
    turnX: 0.06,
    breathAmp: 3.0,
  },
  alert: {
    n1Ang: -1.57, n1Len: 108,
    n2Ang: -1.57, n2Len: 106,
    n3Ang: -1.57, n3Len: 92,
    headTilt: 0.0,
    headScale: 0.99,
    billPitch: -0.18,
    jawDrop: 0.1,
    upperLift: 0.04,
    upperLid: 0.0,
    lowerLid: 0.0,
    browPress: 0.0,
    smileAmt: 0.0,
    glareAmt: 0.0,
    turnX: 0.0,
    breathAmp: 1.4,
  },
  curious: {
    n1Ang: -1.48, n1Len: 95,
    n2Ang: -1.39, n2Len: 94,
    n3Ang: -1.49, n3Len: 82,
    headTilt: 0.22,
    headScale: 1.03,
    billPitch: 0.08,
    jawDrop: 0.04,
    upperLift: 0.0,
    upperLid: 0.02,
    lowerLid: 0.04,
    browPress: 0.0,
    smileAmt: 0.0,
    glareAmt: 0.0,
    turnX: 0.22,
    breathAmp: 2.0,
  },
  calm: {
    n1Ang: -1.6, n1Len: 82,
    n2Ang: -1.535, n2Len: 80,
    n3Ang: -1.575, n3Len: 72,
    headTilt: -0.035,
    headScale: 1.0,
    billPitch: 0.1,
    jawDrop: 0.0,
    upperLift: 0.0,
    upperLid: 0.34,
    lowerLid: 0.16,
    browPress: 0.05,
    smileAmt: 0.35,
    glareAmt: 0.0,
    turnX: 0.0,
    breathAmp: 2.6,
  },
  annoyed: {
    n1Ang: -1.54, n1Len: 70,
    n2Ang: -1.60, n2Len: 66,
    n3Ang: -1.57, n3Len: 60,
    headTilt: -0.02,
    headScale: 1.15,
    billPitch: 0.16,
    jawDrop: 0.54,
    upperLift: 0.08,
    upperLid: 0.36,
    lowerLid: 0.24,
    browPress: 0.94,
    smileAmt: 0.0,
    glareAmt: 1.0,
    turnX: 0.0,
    breathAmp: 1.4,
  },
}

const POKE_LINES: { pose: GoosePose; text: string }[] = [
  { pose: 'curious', text: '왜 불러? 단어 외울 시간 아니야?' },
  { pose: 'alert', text: '깜짝이야! 집중하고 있었어!' },
  { pose: 'calm', text: '오늘 목표 단어 다 채워보자.' },
  { pose: 'annoyed', text: '찌르지 말고 Space 눌러서 말해봐!' },
]

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}
function clamp(v: number, mn: number, mx: number): number {
  return Math.max(mn, Math.min(mx, v))
}
function smoothstep(e0: number, e1: number, x: number): number {
  const k = clamp((x - e0) / (e1 - e0), 0, 1)
  return k * k * (3 - 2 * k)
}
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Pt {
  x: number
  y: number
}

function catmullRom2D(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const t2 = t * t
  const t3 = t2 * t
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  }
}

function buildNeckFeathers() {
  const rnd = mulberry32(9901)
  const rows = 24
  const items: Array<{
    t: number
    u: number
    len: number
    width: number
    curl: number
    isLight: boolean
    alpha: number
    wisp: boolean
  }> = []
  for (let r = 0; r < rows; r++) {
    const rowT = lerp(0.05, 0.94, r / (rows - 1))
    const count = rowT < 0.28 ? 13 : rowT < 0.55 ? 9 : 7
    for (let k = 0; k < count; k++) {
      const uBase = (k + 0.5) / count
      const u = clamp(uBase + (rnd() - 0.5) * (0.72 / count), 0.04, 0.96)
      items.push({
        t: clamp(rowT + (rnd() - 0.5) * 0.028, 0.03, 0.96),
        u,
        len: (12 + (1 - rowT) * 20) * (0.8 + rnd() * 0.42),
        width: (1.6 + (1 - rowT) * 1.4) * (0.75 + rnd() * 0.5),
        curl: (rnd() - 0.5) * 0.25,
        isLight: rnd() > 0.42,
        alpha: 0.07 + rnd() * 0.1,
        wisp: rnd() > 0.55,
      })
    }
  }
  return items
}

function buildHeadFeathers() {
  const rnd = mulberry32(7312)
  const items: Array<{
    x: number
    y: number
    len: number
    ang: number
    width: number
    isLight: boolean
    alpha: number
  }> = []
  const bands = [
    { n: 20, xR: 32, yMin: -62, yMax: -34, len: 9, angSpread: 0.45 },
    { n: 22, xR: 46, yMin: -32, yMax: 22, len: 10, angSpread: 0.28 },
    { n: 16, xR: 28, yMin: 20, yMax: 44, len: 9, angSpread: 0.32 },
  ]
  for (const b of bands) {
    for (let i = 0; i < b.n; i++) {
      const x = (rnd() * 2 - 1) * b.xR
      const y = lerp(b.yMin, b.yMax, rnd())
      const radial = x / Math.max(1, b.xR)
      items.push({
        x,
        y,
        len: b.len * (0.7 + rnd() * 0.6),
        ang: Math.PI * 0.5 + radial * 0.48 + (rnd() - 0.5) * b.angSpread,
        width: 0.8 + rnd() * 0.75,
        isLight: rnd() > 0.48,
        alpha: 0.06 + rnd() * 0.09,
      })
    }
  }
  return items
}

function buildBillGrain() {
  const rnd = mulberry32(3108)
  const lines = []
  for (let i = 0; i < 24; i++) {
    const u = (rnd() - 0.5) * 1.85
    const t0 = rnd() * 0.65
    const t1 = clamp(t0 + 0.14 + rnd() * 0.26, 0.08, 0.94)
    lines.push({ u, t0, t1, alpha: 0.06 + rnd() * 0.11, isLight: rnd() > 0.58 })
  }
  const speckles = []
  for (let i = 0; i < 36; i++) {
    speckles.push({
      u: (rnd() - 0.5) * 1.75,
      t: 0.08 + rnd() * 0.84,
      r: 0.45 + rnd() * 0.9,
      alpha: 0.05 + rnd() * 0.1,
      dark: rnd() > 0.35,
    })
  }
  return { lines, speckles }
}

export function GooseCompanion() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const pose = useGooseStore((s) => s.pose)
  const bubbleText = useGooseStore((s) => s.bubbleText)
  const speaking = useGooseStore((s) => s.speaking)
  const speakDurationSec = useGooseStore((s) => s.speakDurationSec)
  const speechNonce = useGooseStore((s) => s.speechNonce)
  const collapsed = useGooseStore((s) => s.collapsed)
  const size = useGooseStore((s) => s.size)
  const react = useGooseStore((s) => s.react)
  const toggleCollapsed = useGooseStore((s) => s.toggleCollapsed)
  const cycleSize = useGooseStore((s) => s.cycleSize)

  // Live animation state kept in a ref for zero React re-renders per frame
  const stateRef = useRef({
    poseName: 'neutral' as GoosePose,
    target: { ...POSES.neutral },
    cur: { ...POSES.neutral },
    lookTarget: { x: 0, y: 0 },
    lookCur: { x: 0, y: 0 },
    time: 0,
    blinkTimer: 0,
    nextBlink: 2.8,
    blinkAmt: 0,
    speaking: false,
    speakElapsed: 0,
    speakDuration: 0,
    happyElapsed: 99,
    syllables: [] as Array<{ t: number; amp: number; dur: number }>,
    jawDyn: 0,
    neckFeathers: buildNeckFeathers(),
    headFeathers: buildHeadFeathers(),
    billGrain: buildBillGrain(),
  })

  // Sync store pose & speaking state into rig ref
  useEffect(() => {
    const st = stateRef.current
    st.poseName = pose
    st.target = { ...POSES[pose] }
    if (pose === 'happy') {
      st.happyElapsed = 0
    }
    if (speaking) {
      st.speaking = true
      st.speakElapsed = 0
      st.speakDuration = Math.max(1.2, speakDurationSec || 2.2)
      const count = Math.max(4, Math.floor(st.speakDuration * 4.4))
      st.syllables = []
      for (let i = 0; i < count; i++) {
        st.syllables.push({
          t: (i / count) * st.speakDuration,
          amp: 0.45 + 0.55 * Math.abs(Math.sin(i * 1.9 + speechNonce * 0.7)),
          dur: 0.15 + 0.08 * Math.abs(Math.cos(i * 2.5)),
        })
      }
    } else {
      st.speaking = false
    }
  }, [pose, speaking, speakDurationSec, speechNonce])

  // Global cursor tracking relative to the companion widget position
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const box = containerRef.current?.getBoundingClientRect()
      if (!box) return
      const cx = box.left + box.width * 0.5
      const cy = box.top + box.height * 0.38
      const nx = clamp((e.clientX - cx) / Math.max(260, window.innerWidth * 0.45), -1, 1)
      const ny = clamp((e.clientY - cy) / Math.max(220, window.innerHeight * 0.45), -1, 1)
      stateRef.current.lookTarget.x = nx
      stateRef.current.lookTarget.y = ny
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [])

  // Main 60fps 2D rig canvas loop
  useEffect(() => {
    if (collapsed) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = 220
    const height = 232
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    let rafId = 0
    let lastTs = performance.now()

    const renderFrame = (ts: number) => {
      const dt = Math.min((ts - lastTs) / 1000, 0.05)
      lastTs = ts
      const st = stateRef.current

      // Update interpolation
      st.time += dt
      if (st.poseName === 'happy') {
        st.happyElapsed += dt
      } else {
        st.happyElapsed = 99
      }
      const k = 1 - Math.exp(-dt * 5.8)
      const keys = Object.keys(st.cur) as Array<keyof PoseParams>
      for (const key of keys) {
        st.cur[key] = lerp(st.cur[key], st.target[key], k)
      }
      const lk = 1 - Math.exp(-dt * 7.2)
      st.lookCur.x = lerp(st.lookCur.x, st.lookTarget.x, lk)
      st.lookCur.y = lerp(st.lookCur.y, st.lookTarget.y, lk)

      // Natural blinking
      st.blinkTimer += dt
      if (st.blinkTimer > st.nextBlink) {
        const bt = st.blinkTimer - st.nextBlink
        const dur = 0.15
        if (bt < dur) {
          st.blinkAmt = Math.sin((bt / dur) * Math.PI)
        } else {
          st.blinkAmt = 0
          st.blinkTimer = 0
          st.nextBlink = 2.6 + Math.random() * 2.8
        }
      }

      // Dynamic jaw movement when speaking or in talk/happy pose
      if (st.speaking) {
        st.speakElapsed += dt
        let val = 0
        for (const s of st.syllables) {
          const d = st.speakElapsed - s.t
          if (d >= 0 && d < s.dur) {
            val = Math.max(val, s.amp * Math.sin((d / s.dur) * Math.PI))
          }
        }
        st.jawDyn = lerp(st.jawDyn, val, 1 - Math.exp(-dt * 24))
        if (st.speakElapsed >= st.speakDuration) {
          st.speaking = false
        }
      } else if (st.poseName === 'talk' || st.poseName === 'happy') {
        const w = 0.5 - 0.5 * Math.cos(st.time * 6.5)
        st.jawDyn = lerp(st.jawDyn, 0.28 + 0.68 * w, 1 - Math.exp(-dt * 18))
      } else {
        st.jawDyn = lerp(st.jawDyn, 0, 1 - Math.exp(-dt * 16))
      }

      // Clear & draw subtle dark studio backdrop inside portrait medallion
      ctx.clearRect(0, 0, width, height)
      const bgGrad = ctx.createRadialGradient(
        width * 0.48,
        height * 0.36,
        8,
        width * 0.5,
        height * 0.5,
        width * 0.65,
      )
      bgGrad.addColorStop(0, '#252322')
      bgGrad.addColorStop(0.65, '#19191b')
      bgGrad.addColorStop(1, '#121214')
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, width, height)

      // Compute spline rig
      const c = st.cur
      const scale = 0.55
      const cx = width * 0.5
      const baseY = height * 0.94
      const breath = Math.sin(st.time * 1.9)
      const sway = Math.sin(st.time * 0.85 + 0.5)
      // Rhythmic headbanging on happy that ramps in cleanly and naturally decays to rest
      const hbIn = smoothstep(0.0, 0.16, st.happyElapsed)
      const hbOut = 1 - smoothstep(1.1, 2.25, st.happyElapsed)
      const hbEnv = hbIn * hbOut
      const hbPhase = st.happyElapsed * 15.0
      const hbWave = Math.sin(hbPhase)
      const hbDown = Math.max(0, hbWave)
      const hbAmp = (c.smileAmt > 0.45 ? (c.smileAmt - 0.45) / 0.55 : 0) * hbEnv
      const headbangY = hbWave * 16 * hbAmp
      const headbangTilt = Math.sin(hbPhase * 0.5) * 0.24 * hbAmp
      const headbangScale = 1 + hbDown * 0.14 * hbAmp
      const headbangPitch = hbWave * 0.34 * hbAmp

      const talkBob = st.jawDyn * 4.2 + headbangY
      // When glaring, lock eyes dead-center on the user!
      const rawLx = clamp(st.lookCur.x + c.turnX, -1.0, 1.0)
      const rawLy = clamp(st.lookCur.y, -1.0, 1.0)
      const lx = lerp(rawLx, 0, c.glareAmt * 0.85)
      const ly = lerp(rawLy, -0.05, c.glareAmt * 0.85)

      const chest = { x: cx, y: baseY + breath * c.breathAmp * 0.55 * scale }
      const a1 = c.n1Ang + sway * 0.015 + lx * 0.045 + headbangTilt * 0.35
      const n1 = {
        x: chest.x + Math.cos(a1) * c.n1Len * scale,
        y: chest.y + Math.sin(a1) * (c.n1Len - hbDown * 12 * hbAmp) * scale,
      }
      const a2 = c.n2Ang + sway * 0.019 + lx * 0.06 + headbangTilt * 0.55
      const n2 = {
        x: n1.x + Math.cos(a2) * c.n2Len * scale,
        y: n1.y + Math.sin(a2) * (c.n2Len - hbDown * 14 * hbAmp) * scale,
      }
      const a3 = c.n3Ang + sway * 0.018 + lx * 0.055 + headbangTilt * 0.7
      const n3 = {
        x: n2.x + Math.cos(a3) * c.n3Len * scale,
        y: n2.y + Math.sin(a3) * (c.n3Len - hbDown * 10 * hbAmp) * scale + talkBob * scale,
      }

      const headTilt = c.headTilt + sway * 0.018 + lx * 0.055 + headbangTilt
      const jawAmt =
        st.poseName === 'talk' || st.poseName === 'happy' || st.speaking
          ? clamp(st.jawDyn, 0, 1)
          : c.jawDrop
      const upperLift =
        st.poseName === 'talk' || st.poseName === 'happy' || st.speaking
          ? clamp(st.jawDyn * 0.16, 0, 0.25)
          : c.upperLift

      const ext = [
        { x: 2 * chest.x - n1.x, y: 2 * chest.y - n1.y },
        chest,
        n1,
        n2,
        n3,
        {
          x: n3.x + Math.sin(headTilt) * 34 * scale,
          y: n3.y - Math.cos(headTilt) * 34 * scale,
        },
      ]
      const spine: Pt[] = []
      const steps = 16
      for (let i = 1; i < ext.length - 2; i++) {
        const m = i === ext.length - 3 ? steps + 1 : steps
        for (let kk = 0; kk < m; kk++) {
          spine.push(catmullRom2D(ext[i - 1], ext[i], ext[i + 1], ext[i + 2], kk / steps))
        }
      }

      // --- Draw Neck & Chest ---
      const total = spine.length
      const leftEdge: Array<{ x: number; y: number; tx: number; ty: number; nx: number; ny: number }> = []
      const rightEdge: Array<{ x: number; y: number; tx: number; ty: number; nx: number; ny: number }> = []

      for (let i = 0; i < total; i++) {
        const t = i / (total - 1)
        const p = spine[i]
        const prev = spine[Math.max(0, i - 1)]
        const next = spine[Math.min(total - 1, i + 1)]
        let tx = next.x - prev.x
        let ty = next.y - prev.y
        const len = Math.hypot(tx, ty) || 1
        tx /= len
        ty /= len
        const nx = -ty
        const ny = tx

        const chestS = clamp(1 - t / 0.44, 0, 1)
        const baseChest = Math.sin(chestS * Math.PI * 0.5) * Math.pow(chestS, 0.55) * 76
        const neckCore = lerp(46, 37.5, Math.pow(t, 0.85))
        const midSwell = Math.sin(t * Math.PI) * 4.2
        const jawBlend = Math.pow(Math.max(0, (t - 0.74) / 0.26), 1.45) * 7.0
        const w = (neckCore + baseChest + midSwell + jawBlend) * scale

        leftEdge.push({ x: p.x - nx * w, y: p.y - ny * w, tx, ty, nx, ny })
        rightEdge.push({ x: p.x + nx * w, y: p.y + ny * w, tx, ty, nx, ny })
      }

      const buildContour = () => {
        ctx.beginPath()
        ctx.moveTo(leftEdge[0].x, leftEdge[0].y + 8 * scale)
        for (let i = 0; i < total; i++) ctx.lineTo(leftEdge[i].x, leftEdge[i].y)
        for (let i = total - 1; i >= 0; i--) ctx.lineTo(rightEdge[i].x, rightEdge[i].y)
        ctx.lineTo(rightEdge[0].x, rightEdge[0].y + 8 * scale)
        const botY = Math.max(leftEdge[0].y, rightEdge[0].y) + 46 * scale
        ctx.bezierCurveTo(
          rightEdge[0].x - 10 * scale,
          botY,
          leftEdge[0].x + 10 * scale,
          botY,
          leftEdge[0].x,
          leftEdge[0].y + 8 * scale,
        )
        ctx.closePath()
      }

      ctx.save()
      buildContour()
      const shift = lx * 0.08
      const neckGrad = ctx.createLinearGradient(
        chest.x - 125 * scale,
        chest.y - 80 * scale,
        chest.x + 125 * scale,
        chest.y - 40 * scale,
      )
      neckGrad.addColorStop(0.0, '#CFC8BC')
      neckGrad.addColorStop(clamp(0.14 + shift, 0.06, 0.28), '#F5F1E8')
      neckGrad.addColorStop(clamp(0.38 + shift, 0.22, 0.54), '#FFFDF8')
      neckGrad.addColorStop(clamp(0.66 + shift, 0.5, 0.8), '#E6DFD2')
      neckGrad.addColorStop(clamp(0.88 + shift, 0.72, 0.96), '#C8C0B2')
      neckGrad.addColorStop(1.0, '#D6CDBE')
      ctx.fillStyle = neckGrad
      ctx.fill()

      ctx.save()
      buildContour()
      ctx.clip()

      // Chin ambient occlusion
      const chinAO = ctx.createRadialGradient(
        n3.x + lx * 4 * scale,
        n3.y + 18 * scale,
        4 * scale,
        n3.x + lx * 4 * scale,
        n3.y + 28 * scale,
        52 * scale,
      )
      chinAO.addColorStop(0.0, 'rgba(104, 92, 80, 0.34)')
      chinAO.addColorStop(0.55, 'rgba(122, 110, 96, 0.14)')
      chinAO.addColorStop(1.0, 'rgba(122, 110, 96, 0.0)')
      ctx.fillStyle = chinAO
      ctx.fillRect(n3.x - 75 * scale, n3.y - 10 * scale, 150 * scale, 95 * scale)

      // Neck feathers
      ctx.lineCap = 'round'
      for (const f of st.neckFeathers) {
        const idxF = f.t * (total - 1)
        const i0 = Math.floor(idxF)
        const i1 = Math.min(total - 1, i0 + 1)
        const frac = idxF - i0
        const L = leftEdge[i0]
        const R = rightEdge[i0]
        const L1 = leftEdge[i1]
        const R1 = rightEdge[i1]
        const fx = lerp(lerp(L.x, R.x, f.u), lerp(L1.x, R1.x, f.u), frac)
        const fy = lerp(lerp(L.y, R.y, f.u), lerp(L1.y, R1.y, f.u), frac)
        const tx = lerp(L.tx, L1.tx, frac)
        const ty = lerp(L.ty, L1.ty, frac)
        const nx = lerp(L.nx, L1.nx, frac)
        const ny = lerp(L.ny, L1.ny, frac)
        const splay = (f.u - 0.5) * (f.t < 0.38 ? 0.55 : 0.22) + f.curl * 0.28
        const dx = -tx + nx * splay
        const dy = -ty + ny * splay
        const dlen = Math.hypot(dx, dy) || 1
        const ux = dx / dlen
        const uy = dy / dlen
        const flen = f.len * scale

        ctx.beginPath()
        ctx.moveTo(fx, fy)
        ctx.quadraticCurveTo(
          fx + ux * flen * 0.55 + nx * flen * (f.wisp ? 0.14 : -0.1),
          fy + uy * flen * 0.55 + ny * flen * (f.wisp ? 0.14 : -0.1),
          fx + ux * flen,
          fy + uy * flen,
        )
        ctx.strokeStyle = f.isLight
          ? `rgba(255, 253, 248, ${f.alpha})`
          : `rgba(118, 107, 94, ${f.alpha * 0.9})`
        ctx.lineWidth = f.width * scale
        ctx.stroke()
      }

      // Smooth dark studio bust fade at bottom (matches #161618 card seamlessly)
      const fadeGrad = ctx.createLinearGradient(0, chest.y - 26 * scale, 0, height)
      fadeGrad.addColorStop(0.0, 'rgba(20, 20, 22, 0.0)')
      fadeGrad.addColorStop(0.75, 'rgba(20, 20, 22, 0.65)')
      fadeGrad.addColorStop(1.0, 'rgba(18, 18, 20, 0.98)')
      ctx.fillStyle = fadeGrad
      ctx.fillRect(0, chest.y - 28 * scale, width, height - (chest.y - 28 * scale))
      ctx.restore()

      // Soft outer neck edges
      const strokeEdge = (edges: typeof leftEdge, alpha: number) => {
        for (let i = 3; i < total - 1; i++) {
          const t = i / (total - 1)
          const a = alpha * smoothstep(0.04, 0.25, t)
          ctx.beginPath()
          ctx.moveTo(edges[i].x, edges[i].y)
          ctx.lineTo(edges[i + 1].x, edges[i + 1].y)
          ctx.strokeStyle = `rgba(74, 62, 52, ${a.toFixed(3)})`
          ctx.lineWidth = (1.35 + (1 - t) * 0.35) * scale
          ctx.stroke()
        }
      }
      strokeEdge(leftEdge, 0.38)
      strokeEdge(rightEdge, 0.44)
      ctx.restore()

      // --- Draw Front Head ---
      const s = scale * c.headScale * headbangScale
      ctx.save()
      ctx.translate(n3.x, n3.y - 17 * s)
      ctx.rotate(headTilt)

      const headShiftX = lx * 4.5 * s
      const billBaseX = lx * 10.5 * s
      const billTipX = lx * 18.5 * s
      const pitchY = (ly * 10.5 + (c.billPitch + headbangPitch) * 20.0) * s

      const buildSkullPath = () => {
        ctx.beginPath()
        ctx.moveTo(0, -64 * s)
        ctx.bezierCurveTo(28 * s, -63 * s, 44 * s, -48 * s, 46.5 * s, -28 * s)
        ctx.bezierCurveTo(49 * s, -14 * s, 50.5 * s, 2 * s, 47.5 * s, 18 * s)
        ctx.bezierCurveTo(43 * s, 36 * s, 26 * s, 46 * s, 0, 48 * s)
        ctx.bezierCurveTo(-26 * s, 46 * s, -43 * s, 36 * s, -47.5 * s, 18 * s)
        ctx.bezierCurveTo(-50.5 * s, 2 * s, -49 * s, -14 * s, -46.5 * s, -28 * s)
        ctx.bezierCurveTo(-44 * s, -48 * s, -28 * s, -63 * s, 0, -64 * s)
        ctx.closePath()
      }

      buildSkullPath()
      const hGrad = ctx.createRadialGradient(
        -18 * s + headShiftX,
        -32 * s,
        6 * s,
        6 * s + headShiftX,
        -6 * s,
        72 * s,
      )
      hGrad.addColorStop(0.0, '#FFFDF9')
      hGrad.addColorStop(0.42, '#F7F3EA')
      hGrad.addColorStop(0.75, '#E4DDD0')
      hGrad.addColorStop(1.0, '#C8C0B2')
      ctx.fillStyle = hGrad
      ctx.fill()

      ctx.save()
      buildSkullPath()
      ctx.clip()

      // Head feathers
      ctx.lineCap = 'round'
      for (const f of st.headFeathers) {
        const fx = (f.x + lx * 3.5) * s
        const fy = (f.y + ly * 2.0) * s
        const fl = f.len * s
        ctx.beginPath()
        ctx.moveTo(fx, fy)
        ctx.lineTo(fx + Math.cos(f.ang) * fl, fy + Math.sin(f.ang) * fl)
        ctx.strokeStyle = f.isLight
          ? `rgba(255, 253, 248, ${f.alpha * 1.1})`
          : `rgba(128, 116, 102, ${f.alpha})`
        ctx.lineWidth = f.width * s
        ctx.stroke()
      }

      // Warm rosy cheek blush when smiling!
      if (c.smileAmt > 0.04) {
        for (const side of [-1, 1] as const) {
          const bx = (side * 30 + lx * 4.5) * s
          const by = (-4 + ly * 2.0) * s
          const blushG = ctx.createRadialGradient(bx, by, 1 * s, bx, by, 15 * s)
          blushG.addColorStop(0.0, `rgba(238, 128, 108, ${(0.34 * c.smileAmt).toFixed(3)})`)
          blushG.addColorStop(0.6, `rgba(238, 128, 108, ${(0.12 * c.smileAmt).toFixed(3)})`)
          blushG.addColorStop(1.0, 'rgba(238, 128, 108, 0)')
          ctx.fillStyle = blushG
          ctx.beginPath()
          ctx.ellipse(bx, by, 15 * s, 10 * s, 0, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.restore()

      // Lateral eyes
      const drawLateralEye = (side: -1 | 1) => {
        const vis = clamp(1.0 - side * lx * 0.42, 0.46, 1.16)
        const ex = (side * 37.8 + lx * 5.8) * s
        const ey = (-19.5 + ly * 2.8) * s
        const erx = 5.4 * vis * s
        const ery = 7.4 * s
        const rot = side * 0.16

        ctx.beginPath()
        ctx.ellipse(ex, ey, erx + 2.0 * s, ery + 1.8 * s, rot, 0, Math.PI * 2)
        const ringG = ctx.createLinearGradient(ex - erx, ey - ery, ex + erx, ey + ery)
        ringG.addColorStop(0.0, '#D49E66')
        ringG.addColorStop(0.55, '#B67F4E')
        ringG.addColorStop(1.0, '#8E5F38')
        ctx.fillStyle = ringG
        ctx.fill()

        ctx.save()
        ctx.beginPath()
        ctx.ellipse(ex, ey, erx, ery, rot, 0, Math.PI * 2)
        ctx.clip()

        const eGrad = ctx.createRadialGradient(
          ex + (lx * 1.2 - side * 1.0) * s,
          ey - 1.5 * s,
          0.6 * s,
          ex,
          ey,
          ery * 1.05,
        )
        eGrad.addColorStop(0.0, '#3C464D')
        eGrad.addColorStop(0.32, '#222022')
        eGrad.addColorStop(0.68, '#141010')
        eGrad.addColorStop(1.0, '#070606')
        ctx.fillStyle = eGrad
        ctx.fillRect(ex - 12 * s, ey - 12 * s, 24 * s, 24 * s)

        // Specular catchlight
        ctx.beginPath()
        ctx.ellipse(
          ex + (-0.9 + lx * 0.7) * s,
          ey - 2.3 * s,
          1.5 * vis * s,
          1.9 * s,
          -0.3,
          0,
          Math.PI * 2,
        )
        ctx.fillStyle = 'rgba(255, 253, 248, 0.95)'
        ctx.fill()

        const uLidBase = clamp(c.upperLid + st.blinkAmt * 0.94, 0, 0.98)
        const lLidBase = clamp(c.lowerLid + st.blinkAmt * 0.5, 0, 0.82)
        if (uLidBase > 0.015 || c.browPress > 0.05) {
          const drop = uLidBase * ery * 1.48
          const innerDrop = c.browPress * 4.6 * s
          const outerDrop = -c.browPress * 1.6 * s
          const leftY = ey - ery + drop + (side < 0 ? outerDrop : innerDrop)
          const rightY = ey - ery + drop + (side < 0 ? innerDrop : outerDrop)
          ctx.beginPath()
          ctx.moveTo(ex - 12 * s, ey - ery - 4 * s)
          ctx.lineTo(ex + 12 * s, ey - ery - 4 * s)
          ctx.lineTo(ex + 12 * s, rightY)
          ctx.quadraticCurveTo(ex, (leftY + rightY) * 0.5 + 1.4 * s, ex - 12 * s, leftY)
          ctx.closePath()
          ctx.fillStyle = '#E8E1D5'
          ctx.fill()
          if (c.glareAmt > 0.15) {
            ctx.strokeStyle = `rgba(62, 46, 36, ${(0.55 * c.glareAmt).toFixed(3)})`
            ctx.lineWidth = 1.3 * s
            ctx.stroke()
          }
        }
        if (lLidBase > 0.015) {
          const rise = lLidBase * ery * 1.55
          // Curved upward happy arch when smiling!
          const smileArch = c.smileAmt * 4.2 * s
          ctx.beginPath()
          ctx.moveTo(ex - 12 * s, ey + ery + 4 * s)
          ctx.lineTo(ex + 12 * s, ey + ery + 4 * s)
          ctx.lineTo(ex + 12 * s, ey + ery - rise)
          ctx.quadraticCurveTo(ex, ey + ery - rise - 1.5 * s - smileArch, ex - 12 * s, ey + ery - rise)
          ctx.closePath()
          ctx.fillStyle = '#E8E1D5'
          ctx.fill()
          if (c.smileAmt > 0.25) {
            ctx.strokeStyle = `rgba(92, 68, 50, ${(0.48 * c.smileAmt).toFixed(3)})`
            ctx.lineWidth = 1.2 * s
            ctx.stroke()
          }
        }
        ctx.restore()

        // Expressive brow ridge: sharply furrowed V-glare when annoyed/glaring
        const outerBrowY = ey - ery - (1.8 + c.glareAmt * 1.8 - c.browPress * 1.2) * s
        const innerBrowY = ey - ery + (c.browPress * 4.4 - 0.5) * s
        ctx.beginPath()
        ctx.moveTo(ex + side * (erx + 3.2 * s), outerBrowY)
        ctx.quadraticCurveTo(
          ex,
          ey - ery - (3.4 - c.browPress * 2.2) * s,
          ex - side * (erx + 2.8 * s),
          innerBrowY,
        )
        ctx.strokeStyle =
          c.glareAmt > 0.2
            ? `rgba(68, 52, 40, ${(0.42 + 0.44 * c.glareAmt).toFixed(3)})`
            : 'rgba(98, 86, 74, 0.36)'
        ctx.lineWidth = (1.6 + c.browPress * 1.4) * s
        ctx.lineCap = 'round'
        ctx.stroke()
      }
      drawLateralEye(-1)
      drawLateralEye(1)

      // Center forehead frown crease when glaring
      if (c.glareAmt > 0.25) {
        ctx.save()
        ctx.strokeStyle = `rgba(74, 58, 46, ${(0.42 * c.glareAmt).toFixed(3)})`
        ctx.lineWidth = 1.5 * s
        ctx.lineCap = 'round'
        for (const side of [-1, 1] as const) {
          ctx.beginPath()
          ctx.moveTo((side * 5.5 + lx * 3) * s, (-25 + ly * 2) * s)
          ctx.lineTo((side * 3.2 + lx * 3) * s, (-18 + ly * 2) * s)
          ctx.stroke()
        }
        ctx.restore()
      }

      // --- Foreshortened Waterfowl Bill ---
      const bY = -9 * s
      const tipY = 33 * s + pitchY * 0.58
      const uLiftPx = upperLift * 14 * s
      const uTipY = tipY - uLiftPx
      const jawDropPx = jawAmt * 31 * s
      const lbTipY = tipY + 12 * s + jawDropPx

      const traceUpperBill = () => {
        ctx.beginPath()
        ctx.moveTo(billBaseX, bY - 12 * s)
        ctx.bezierCurveTo(billBaseX + 19 * s, bY - 9 * s, billBaseX + 29 * s, bY + 2 * s, billBaseX + 27.5 * s, bY + 13 * s)
        ctx.bezierCurveTo(billTipX + 24 * s, uTipY - 4 * s, billTipX + 18 * s, uTipY + 6 * s, billTipX, uTipY + 7 * s)
        ctx.bezierCurveTo(billTipX - 18 * s, uTipY + 6 * s, billTipX - 24 * s, uTipY - 4 * s, billBaseX - 27.5 * s, bY + 13 * s)
        ctx.bezierCurveTo(billBaseX - 29 * s, bY + 2 * s, billBaseX - 19 * s, bY - 9 * s, billBaseX, bY - 12 * s)
        ctx.closePath()
      }

      // Lower mandible
      ctx.beginPath()
      ctx.moveTo(billBaseX - 25.5 * s, bY + 12 * s)
      ctx.bezierCurveTo(billBaseX - 23 * s, lbTipY - 10 * s, billTipX - 19 * s, lbTipY + 5 * s, billTipX, lbTipY + 6 * s)
      ctx.bezierCurveTo(billTipX + 19 * s, lbTipY + 5 * s, billBaseX + 23 * s, lbTipY - 10 * s, billBaseX + 25.5 * s, bY + 12 * s)
      ctx.closePath()
      const lbGrad = ctx.createLinearGradient(billBaseX - 22 * s, bY + 12 * s, billTipX + 22 * s, lbTipY + 6 * s)
      lbGrad.addColorStop(0.0, '#A54A14')
      lbGrad.addColorStop(0.32, '#D37228')
      lbGrad.addColorStop(0.55, '#E38A3E')
      lbGrad.addColorStop(0.85, '#C05B1E')
      lbGrad.addColorStop(1.0, '#964212')
      ctx.fillStyle = lbGrad
      ctx.fill()

      // Open mouth & tongue
      if (jawAmt > 0.03) {
        const mouthTopY = uTipY + 1 * s
        const mouthBotY = lbTipY - 5 * s
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(billBaseX - 23.5 * s, bY + 11 * s)
        ctx.bezierCurveTo(billBaseX - 18 * s, mouthTopY + 1 * s, billTipX - 16 * s, mouthTopY + 3 * s, billTipX, mouthTopY + 3 * s)
        ctx.bezierCurveTo(billTipX + 16 * s, mouthTopY + 3 * s, billBaseX + 18 * s, mouthTopY + 1 * s, billBaseX + 23.5 * s, bY + 11 * s)
        ctx.bezierCurveTo(billBaseX + 21 * s, mouthBotY - 8 * s, billTipX + 15 * s, mouthBotY + 3 * s, billTipX, mouthBotY + 4 * s)
        ctx.bezierCurveTo(billTipX - 15 * s, mouthBotY + 3 * s, billBaseX - 21 * s, mouthBotY - 8 * s, billBaseX - 23.5 * s, bY + 11 * s)
        ctx.closePath()

        const mGrad = ctx.createRadialGradient(
          lerp(billBaseX, billTipX, 0.48),
          lerp(mouthTopY, mouthBotY, 0.32),
          2 * s,
          lerp(billBaseX, billTipX, 0.5),
          lerp(mouthTopY, mouthBotY, 0.52),
          28 * s,
        )
        mGrad.addColorStop(0.0, '#441614')
        mGrad.addColorStop(0.45, '#7E312B')
        mGrad.addColorStop(0.82, '#A74D44')
        mGrad.addColorStop(1.0, '#BE665B')
        ctx.fillStyle = mGrad
        ctx.fill()
        ctx.clip()

        const tLift = Math.sin(st.time * 18) * 2.0 * st.jawDyn * s
        const tongueCx = lerp(billBaseX, billTipX, 0.58)
        const tongueCy = lerp(mouthTopY + 10 * s, mouthBotY - 2 * s, 0.62) + tLift
        const tRx = (10.5 + jawAmt * 1.5) * s
        const tRy = (5.0 + jawAmt * 5.8) * s
        ctx.beginPath()
        ctx.moveTo(tongueCx - tRx, mouthBotY + 6 * s)
        ctx.quadraticCurveTo(tongueCx - tRx * 0.9, tongueCy - tRy, tongueCx, tongueCy - tRy)
        ctx.quadraticCurveTo(tongueCx + tRx * 0.9, tongueCy - tRy, tongueCx + tRx, mouthBotY + 6 * s)
        ctx.closePath()
        ctx.fillStyle = '#DC786D'
        ctx.fill()
        ctx.restore()
      }

      // Upper mandible
      traceUpperBill()
      const ubGrad = ctx.createLinearGradient(billBaseX - 28 * s, bY - 6 * s, billTipX + 28 * s, uTipY + 6 * s)
      ubGrad.addColorStop(0.0, '#A84E18')
      ubGrad.addColorStop(0.22, '#DB7B2D')
      ubGrad.addColorStop(0.46, '#F29F50')
      ubGrad.addColorStop(0.7, '#DE7B2C')
      ubGrad.addColorStop(0.92, '#BA591D')
      ubGrad.addColorStop(1.0, '#9A4313')
      ctx.fillStyle = ubGrad
      ctx.fill()

      ctx.save()
      traceUpperBill()
      ctx.clip()

      // Keratin grain
      for (const sp of st.billGrain.speckles) {
        const sx = lerp(billBaseX, billTipX, sp.t) + sp.u * lerp(24, 16, sp.t) * s
        const sy = lerp(bY - 5 * s, uTipY + 2 * s, sp.t)
        ctx.beginPath()
        ctx.arc(sx, sy, sp.r * s, 0, Math.PI * 2)
        ctx.fillStyle = sp.dark
          ? `rgba(110, 44, 14, ${sp.alpha})`
          : `rgba(255, 232, 198, ${sp.alpha})`
        ctx.fill()
      }

      // Nostrils
      for (const side of [-1, 1] as const) {
        const nx = lerp(billBaseX, billTipX, 0.4) + side * (11.2 - side * lx * 1.4) * s
        const ny = lerp(bY - 1 * s, uTipY - 2 * s, 0.4)
        ctx.beginPath()
        ctx.ellipse(nx, ny, 2.9 * s, 5.7 * s, side * -0.22, 0, Math.PI * 2)
        ctx.fillStyle = '#2B1107'
        ctx.fill()
      }

      // Bill nail (dertrum)
      ctx.beginPath()
      ctx.ellipse(billTipX, uTipY + 0.8 * s, 9.6 * s, 5.4 * s, 0, 0, Math.PI * 2)
      const nailG = ctx.createRadialGradient(
        billTipX - 2.4 * s,
        uTipY - 1.2 * s,
        1.0 * s,
        billTipX,
        uTipY + 1.0 * s,
        10 * s,
      )
      nailG.addColorStop(0.0, '#FFF4E6')
      nailG.addColorStop(0.55, '#F0CCA7')
      nailG.addColorStop(1.0, '#C88958')
      ctx.fillStyle = nailG
      ctx.fill()
      ctx.restore()

      // Lore feather blend
      ctx.beginPath()
      ctx.moveTo(billBaseX - 30 * s, bY + 3 * s)
      ctx.bezierCurveTo(billBaseX - 22 * s, bY - 19 * s, billBaseX + 22 * s, bY - 19 * s, billBaseX + 30 * s, bY + 3 * s)
      ctx.bezierCurveTo(billBaseX + 16 * s, bY - 5 * s, billBaseX - 16 * s, bY - 5 * s, billBaseX - 30 * s, bY + 3 * s)
      ctx.closePath()
      const loreG = ctx.createLinearGradient(billBaseX, bY - 14 * s, billBaseX, bY + 2 * s)
      loreG.addColorStop(0.0, 'rgba(247, 243, 234, 0.96)')
      loreG.addColorStop(0.75, 'rgba(235, 227, 214, 0.88)')
      loreG.addColorStop(1.0, 'rgba(218, 206, 190, 0.0)')
      ctx.fillStyle = loreG
      ctx.fill()

      ctx.restore()

      rafId = window.requestAnimationFrame(renderFrame)
    }

    rafId = window.requestAnimationFrame(renderFrame)
    return () => window.cancelAnimationFrame(rafId)
  }, [collapsed])

  const handlePoke = () => {
    const pick = POKE_LINES[Math.floor(Math.random() * POKE_LINES.length)]
    react({
      pose: pick.pose,
      bubble: pick.text,
      speak: true,
      speakDurationSec: 2.0,
      resetAfterMs: 3200,
    })
  }

  return (
    <div
      ref={containerRef}
      className="pointer-events-none fixed right-3 bottom-3 z-30 flex flex-col items-end gap-2 sm:right-5 sm:bottom-5"
    >
      {/* Floating Duolingo-style reaction speech bubble */}
      {!collapsed && bubbleText && (
        <div
          key={`${speechNonce}-${bubbleText}`}
          className="motion-pop pointer-events-auto max-w-[220px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)]/95 px-3.5 py-2 text-xs leading-relaxed font-medium text-[var(--text-primary)] shadow-lg backdrop-blur-sm sm:max-w-[240px]"
        >
          {bubbleText}
        </div>
      )}

      {collapsed ? (
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label="거위 도우미 열기"
          className="btn-tactile pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)]/95 px-3.5 text-xs font-medium text-[var(--text-secondary)] shadow-lg backdrop-blur-sm hover:border-[var(--accent-border)] hover:text-[var(--text-primary)]"
        >
          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
          거위 코치
          <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} />
        </button>
      ) : (
        <div className="motion-pop pointer-events-auto relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[#141416] shadow-xl">
          <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1">
            <button
              type="button"
              onClick={cycleSize}
              aria-label={`거위 크기 변경 (현재 ${SIZE_PRESETS[size].label})`}
              title="크기 변경 (S / M / L)"
              className="btn-tactile font-mono-num flex h-6 min-w-[24px] items-center justify-center rounded-md bg-[#141416]/75 px-1.5 text-[10px] font-medium text-[var(--text-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
            >
              {SIZE_PRESETS[size].label}
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="거위 도우미 접기"
              title="접기"
              className="btn-tactile flex h-6 w-6 items-center justify-center rounded-md bg-[#141416]/75 text-[var(--text-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
            >
              <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>

          <button
            type="button"
            onClick={handlePoke}
            aria-label="거위 코치와 상호작용"
            title="클릭해 보세요"
            className="block focus-visible:outline-offset-[-3px]"
          >
            <canvas
              ref={canvasRef}
              className={`block transition-[width,height] duration-300 ease-out ${SIZE_PRESETS[size].className}`}
            />
          </button>
        </div>
      )}
    </div>
  )
}
