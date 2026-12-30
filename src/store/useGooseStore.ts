import { create } from 'zustand'

export type GoosePose =
  | 'neutral'
  | 'talk'
  | 'happy'
  | 'alert'
  | 'curious'
  | 'calm'
  | 'annoyed'

export type GooseSize = 'sm' | 'md' | 'lg'

interface GooseState {
  pose: GoosePose
  bubbleText: string | null
  speaking: boolean
  speakDurationSec: number
  speechNonce: number
  collapsed: boolean
  size: GooseSize

  setPose: (pose: GoosePose) => void
  react: (params: {
    pose: GoosePose
    bubble?: string | null
    speak?: boolean
    speakDurationSec?: number
    resetAfterMs?: number
  }) => void
  stopSpeaking: (fallbackPose?: GoosePose) => void
  toggleCollapsed: () => void
  cycleSize: () => void
}

let resetTimer: number | null = null

function clearResetTimer() {
  if (resetTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(resetTimer)
    resetTimer = null
  }
}

function loadInitialSize(): GooseSize {
  if (typeof window === 'undefined') return 'md'
  const saved = window.localStorage.getItem('airvoca-goose-size')
  if (saved === 'sm' || saved === 'md' || saved === 'lg') return saved
  return 'md'
}

export const useGooseStore = create<GooseState>((set) => ({
  pose: 'neutral',
  bubbleText: null,
  speaking: false,
  speakDurationSec: 0,
  speechNonce: 0,
  collapsed: false,
  size: loadInitialSize(),

  setPose: (pose) => {
    clearResetTimer()
    set({ pose, speaking: pose === 'talk' })
  },

  react: ({ pose, bubble = null, speak = false, speakDurationSec, resetAfterMs }) => {
    clearResetTimer()
    const duration =
      speakDurationSec ??
      (bubble ? Math.min(4.8, Math.max(1.4, bubble.length * 0.095)) : 1.8)

    set((state) => ({
      pose,
      bubbleText: bubble,
      speaking: speak,
      speakDurationSec: speak ? duration : 0,
      speechNonce: state.speechNonce + 1,
    }))

    if (resetAfterMs && resetAfterMs > 0 && typeof window !== 'undefined') {
      resetTimer = window.setTimeout(() => {
        set({ pose: 'neutral', bubbleText: null, speaking: false })
        resetTimer = null
      }, resetAfterMs)
    }
  },

  stopSpeaking: (fallbackPose = 'neutral') => {
    clearResetTimer()
    set({ speaking: false, pose: fallbackPose })
  },

  toggleCollapsed: () => set((state) => ({ collapsed: !state.collapsed })),

  cycleSize: () =>
    set((state) => {
      const order: GooseSize[] = ['sm', 'md', 'lg']
      const next = order[(order.indexOf(state.size) + 1) % order.length]
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('airvoca-goose-size', next)
      }
      return { size: next }
    }),
}))
