let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioContextClass) return null
  if (!audioCtx) {
    audioCtx = new AudioContextClass()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  startOffsetSec = 0,
): void {
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime + startOffsetSec
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(frequency, now)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + durationSec + 0.02)
}

/** Short soft beep for 3-2-1 countdown */
export function playCountdownBeep(isFinal = false): void {
  if (isFinal) {
    playTone(880, 0.14, 'sine', 0.09)
  } else {
    playTone(540, 0.09, 'sine', 0.06)
  }
}

/** Subtle rising ping when mic starts listening */
export function playMicStartBeep(): void {
  playTone(620, 0.08, 'sine', 0.06, 0)
  playTone(840, 0.1, 'sine', 0.05, 0.055)
}

const PENTATONIC_ROOTS = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66] // D5..D6

/** Clean two-note positive chime that gently ascends with combo streak */
export function playCorrectSound(combo = 1): void {
  const idx = Math.min(PENTATONIC_ROOTS.length - 1, Math.max(0, combo - 1))
  const base = PENTATONIC_ROOTS[idx]
  const fifth = base * 1.498 // clean musical fifth
  playTone(base, 0.12, 'triangle', 0.075, 0)
  playTone(fifth, 0.22, 'triangle', 0.085, 0.085)
}

/** Warm three-note chord when clearing an entire session */
export function playSessionCompleteSound(): void {
  playTone(587.33, 0.18, 'triangle', 0.07, 0) // D5
  playTone(739.99, 0.22, 'triangle', 0.075, 0.09) // F#5
  playTone(880.0, 0.28, 'triangle', 0.08, 0.18) // A5
  playTone(1174.66, 0.4, 'triangle', 0.085, 0.27) // D6
}

/** Soft low two-note negative tone */
export function playWrongSound(): void {
  playTone(260, 0.14, 'sawtooth', 0.045, 0)
  playTone(200, 0.22, 'sawtooth', 0.04, 0.11)
}
