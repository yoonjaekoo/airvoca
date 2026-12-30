export const FPS = 60
export const WIDTH = 1920
export const HEIGHT = 1080
export const DURATION_FRAMES = 1800 // 30.0 seconds

export const COLORS = {
  bgObsidian: '#0b0b0d',
  bgDeep: '#0f0f10',
  bgPage: '#141415',
  bgCard: '#19191b',
  bgRaised: '#232325',
  bgRaisedHover: '#2a2a2d',

  borderHairline: 'rgba(237, 237, 237, 0.08)',
  borderStrong: 'rgba(237, 237, 237, 0.15)',

  textPrimary: '#ededed',
  textSecondary: '#a1a1a6',
  textMuted: '#85858b',

  accent: '#e08a3c',
  accentBright: '#f2a459',
  accentSoft: 'rgba(224, 138, 60, 0.14)',
  accentBorder: 'rgba(224, 138, 60, 0.42)',

  positive: '#4cc38a',
  positiveSoft: 'rgba(76, 195, 138, 0.13)',
  positiveBorder: 'rgba(76, 195, 138, 0.36)',

  negative: '#e5484d',
  negativeSoft: 'rgba(229, 72, 77, 0.13)',
  negativeBorder: 'rgba(229, 72, 77, 0.36)',
} as const

export const FONTS = {
  sans: '"Pretendard Variable", "Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif',
  mono: '"JetBrains Mono", "Cascadia Code", "Consolas", ui-monospace, monospace',
} as const

export const SCENE = {
  intro: { start: 0, duration: 235 },
  oralTest: { start: 215, duration: 455 },
  retryLoop: { start: 650, duration: 380 },
  radioMode: { start: 1010, duration: 320 },
  geminiExtract: { start: 1310, duration: 285 },
  outro: { start: 1575, duration: 225 },
} as const
