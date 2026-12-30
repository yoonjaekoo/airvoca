import React from 'react'
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { COLORS, FONTS } from '../theme'

export function BrandMark({
  size = 36,
  animate = false,
  frameOffset = 0,
}: {
  size?: number
  animate?: boolean
  frameOffset?: number
}) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const f = Math.max(0, frame - frameOffset)

  const bars = [
    { x: 2, y: 6, h: 6, fill: '#85858b', delay: 0 },
    { x: 6, y: 3, h: 12, fill: '#e08a3c', delay: 4 },
    { x: 10, y: 5, h: 8, fill: '#ededed', delay: 8 },
    { x: 14, y: 7, h: 4, fill: '#85858b', delay: 12 },
  ]

  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none">
      {bars.map((b, i) => {
        const s = animate
          ? spring({
              frame: Math.max(0, f - b.delay),
              fps,
              config: { damping: 14, stiffness: 180, mass: 0.7 },
            })
          : 1
        const pulse = animate
          ? 1 + 0.08 * Math.sin(f * 0.14 + i * 1.1) * Math.min(1, f / 25)
          : 1
        const h = b.h * s * pulse
        const y = 9 - h / 2
        return (
          <rect
            key={i}
            x={b.x}
            y={y}
            width={2.2}
            height={Math.max(0.2, h)}
            rx={1.1}
            fill={b.fill}
          />
        )
      })}
    </svg>
  )
}

export function Keycap({
  children,
  pressed = false,
  highlight = false,
}: {
  children: React.ReactNode
  pressed?: boolean
  highlight?: boolean
}) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 32,
        height: 30,
        padding: '0 10px',
        borderRadius: 7,
        border: `1px solid ${highlight ? COLORS.accentBorder : COLORS.borderStrong}`,
        backgroundColor: highlight ? COLORS.accentSoft : COLORS.bgRaised,
        boxShadow: pressed
          ? 'inset 0 1px 2px rgba(0,0,0,0.6)'
          : 'inset 0 -2px 0 rgba(0, 0, 0, 0.45), 0 2px 6px rgba(0,0,0,0.25)',
        fontFamily: FONTS.mono,
        fontSize: 13,
        fontWeight: 500,
        color: highlight ? COLORS.accentBright : COLORS.textSecondary,
        transform: pressed ? 'translateY(2px) scale(0.95)' : 'translateY(0) scale(1)',
        lineHeight: 1,
      }}
    >
      {children}
    </span>
  )
}

export function StudioBackdrop({
  accentX = 50,
  accentY = 38,
  accentIntensity = 0.11,
  showGrid = true,
  tintColor = '224, 138, 60',
}: {
  accentX?: number
  accentY?: number
  accentIntensity?: number
  showGrid?: boolean
  tintColor?: string
}) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: COLORS.bgObsidian,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      {/* Subtle architectural dot/line grid */}
      {showGrid && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'linear-gradient(rgba(237,237,237,0.028) 1px, transparent 1px), linear-gradient(90deg, rgba(237,237,237,0.028) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage:
              'radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0.85) 0%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0.85) 0%, transparent 100%)',
          }}
        />
      )}

      {/* Warm studio condenser overhead spotlight */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse 56% 52% at ${accentX}% ${accentY}%, rgba(${tintColor}, ${accentIntensity}) 0%, rgba(${tintColor}, ${accentIntensity * 0.25}) 45%, transparent 78%)`,
        }}
      />

      {/* Subtle vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 85% 85% at 50% 50%, transparent 55%, rgba(0, 0, 0, 0.55) 100%)',
        }}
      />
    </div>
  )
}

export function SceneSectionHeader({
  index,
  kicker,
  title,
  localFrame,
}: {
  index: string
  kicker: string
  title: string
  localFrame: number
}) {
  const { fps } = useVideoConfig()
  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 18, stiffness: 150, mass: 0.8 },
  })
  const y = interpolate(enter, [0, 1], [18, 0])
  const opacity = interpolate(enter, [0, 0.7], [0, 1], { extrapolateRight: 'clamp' })

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        transform: `translateY(${y}px)`,
        opacity,
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          fontFamily: FONTS.mono,
          fontSize: 14,
          letterSpacing: '0.08em',
          color: COLORS.accent,
          textTransform: 'uppercase',
        }}
      >
        <span
          style={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            backgroundColor: COLORS.accent,
            boxShadow: `0 0 10px ${COLORS.accent}`,
          }}
        />
        <span>{index}</span>
        <span style={{ color: COLORS.borderStrong }}>/</span>
        <span style={{ color: COLORS.textSecondary }}>{kicker}</span>
      </div>
      <div
        style={{
          fontFamily: FONTS.sans,
          fontSize: 44,
          fontWeight: 600,
          letterSpacing: '-0.03em',
          lineHeight: 1.15,
          color: COLORS.textPrimary,
        }}
      >
        {title}
      </div>
    </div>
  )
}

export function LiveWaveformBars({
  frame,
  bars = 18,
  width = 148,
  height = 42,
  color = COLORS.accent,
  energy = 1,
}: {
  frame: number
  bars?: number
  width?: number
  height?: number
  color?: string
  energy?: number
}) {
  const gap = 3.5
  const barWidth = (width - gap * (bars - 1)) / bars

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap,
        width,
        height,
      }}
    >
      {Array.from({ length: bars }).map((_, i) => {
        const distFromCenter = Math.abs(i - (bars - 1) / 2) / (bars / 2)
        const envelope = 1 - distFromCenter * 0.65
        const t = frame * 0.24
        const wave =
          0.42 +
          0.32 * Math.sin(t + i * 0.85) +
          0.26 * Math.cos(t * 1.45 - i * 1.3)
        const amp = Math.max(0.14, Math.min(1, wave * envelope * energy + 0.08))
        const barH = Math.max(5, amp * (height - 4))
        return (
          <div
            key={i}
            style={{
              width: barWidth,
              height: barH,
              borderRadius: barWidth / 2,
              backgroundColor: color,
            }}
          />
        )
      })}
    </div>
  )
}

export function AppHeaderBar({
  activeTab = 'test',
  wordCount = 24,
  geminiOn = true,
}: {
  activeTab?: 'home' | 'test' | 'vocab' | 'settings'
  wordCount?: number
  geminiOn?: boolean
}) {
  const tabs: Array<{ id: 'home' | 'test' | 'vocab' | 'settings'; label: string; meta?: string }> = [
    { id: 'home', label: '홈' },
    { id: 'test', label: '테스트' },
    { id: 'vocab', label: '단어장', meta: String(wordCount) },
    { id: 'settings', label: '설정', meta: geminiOn ? 'ON' : undefined },
  ]
  return (
    <div
      style={{
        height: 58,
        padding: '0 28px',
        borderBottom: `1px solid ${COLORS.borderHairline}`,
        backgroundColor: 'rgba(20, 20, 21, 0.96)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <BrandMark size={20} />
        <span
          style={{
            fontFamily: FONTS.sans,
            fontSize: 16,
            fontWeight: 600,
            letterSpacing: '-0.015em',
            color: COLORS.textPrimary,
          }}
        >
          AirVoca
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'stretch', height: '100%', gap: 8 }}>
        {tabs.map((tab) => {
          const selected = tab.id === activeTab
          return (
            <div
              key={tab.id}
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '0 12px',
                fontFamily: FONTS.sans,
                fontSize: 14,
                fontWeight: 500,
                color: selected ? COLORS.textPrimary : COLORS.textMuted,
              }}
            >
              <span>{tab.label}</span>
              {tab.meta && (
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 11,
                    color: tab.id === 'settings' ? COLORS.positive : COLORS.textMuted,
                  }}
                >
                  {tab.meta}
                </span>
              )}
              {selected && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: 2,
                    borderRadius: 2,
                    backgroundColor: COLORS.accent,
                  }}
                />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
