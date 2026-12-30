import React from 'react'
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { BrandMark, StudioBackdrop } from '../components/StudioPrimitives'
import { COLORS, FONTS } from '../theme'

export const Scene1Intro: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  // Global exit dissolve (frames 198 -> 235)
  const exitProgress = interpolate(frame, [198, 232], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
  const sceneOpacity = 1 - exitProgress
  const sceneScale = interpolate(exitProgress, [0, 1], [1, 0.94])
  const sceneY = interpolate(exitProgress, [0, 1], [0, -28])

  // Top studio status bar fade in
  const hudOpacity = interpolate(frame, [10, 32], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // Brand lockup entrance
  const markSpring = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 16, stiffness: 150, mass: 0.75 },
  })
  const wordmarkSpring = spring({
    frame: Math.max(0, frame - 26),
    fps,
    config: { damping: 18, stiffness: 130, mass: 0.85 },
  })

  // Center mark slides left smoothly as wordmark expands
  const wordmarkWidth = interpolate(wordmarkSpring, [0, 1], [0, 320])
  const wordmarkOpacity = interpolate(wordmarkSpring, [0, 0.5], [0, 1], {
    extrapolateRight: 'clamp',
  })

  // Main Korean headline mask reveal
  const line1Spring = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 19, stiffness: 135, mass: 0.85 },
  })
  const line2Spring = spring({
    frame: Math.max(0, frame - 78),
    fps,
    config: { damping: 19, stiffness: 135, mass: 0.85 },
  })
  const highlightSweep = interpolate(frame, [96, 128], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  })

  const subSpring = spring({
    frame: Math.max(0, frame - 106),
    fps,
    config: { damping: 20, stiffness: 120 },
  })

  // Subtle ambient waveform ribbon along the bottom
  const ribbonOpacity = interpolate(frame, [45, 85], [0, 0.55], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const ribbonBars = 64

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: sceneOpacity,
      }}
    >
      <StudioBackdrop
        accentX={50}
        accentY={44}
        accentIntensity={interpolate(frame, [0, 45], [0.02, 0.14], { extrapolateRight: 'clamp' })}
      />

      {/* Minimalist studio corner telemetry */}
      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 64,
          right: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: hudOpacity,
          fontFamily: FONTS.mono,
          fontSize: 13,
          color: COLORS.textMuted,
          letterSpacing: '0.06em',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: COLORS.accent,
              boxShadow: `0 0 12px ${COLORS.accent}`,
              opacity: 0.65 + 0.35 * Math.sin(frame * 0.15),
            }}
          />
          <span style={{ color: COLORS.textSecondary }}>ON AIR</span>
          <span style={{ opacity: 0.35 }}>•</span>
          <span>STUDIO VOCAL TRAINER</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span>WEB SPEECH API</span>
          <span style={{ opacity: 0.35 }}>|</span>
          <span>48kHz MONO</span>
        </div>
      </div>

      {/* Main kinetic stage */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `translateY(${sceneY}px) scale(${sceneScale})`,
        }}
      >
        {/* Expanding Brand Lockup */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: interpolate(wordmarkSpring, [0, 1], [0, 22]),
            transform: `scale(${interpolate(markSpring, [0, 1], [0.65, 1])})`,
            opacity: interpolate(markSpring, [0, 0.4], [0, 1], { extrapolateRight: 'clamp' }),
          }}
        >
          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: 22,
              backgroundColor: COLORS.bgCard,
              border: `1px solid ${COLORS.borderStrong}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)',
              flexShrink: 0,
            }}
          >
            <BrandMark size={44} animate frameOffset={12} />
          </div>

          <div
            style={{
              width: wordmarkWidth,
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              opacity: wordmarkOpacity,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.sans,
                fontSize: 76,
                fontWeight: 700,
                letterSpacing: '-0.04em',
                color: COLORS.textPrimary,
                whiteSpace: 'nowrap',
                lineHeight: 1,
              }}
            >
              AirVoca
            </span>
          </div>
        </div>

        {/* Hairline divider */}
        <div
          style={{
            marginTop: 42,
            marginBottom: 38,
            width: interpolate(line1Spring, [0, 1], [0, 88]),
            height: 1.5,
            background: `linear-gradient(90deg, transparent, ${COLORS.accent}, transparent)`,
            opacity: interpolate(line1Spring, [0, 0.5], [0, 0.85], { extrapolateRight: 'clamp' }),
          }}
        />

        {/* Masked 2-line Korean Tagline */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            textAlign: 'center',
          }}
        >
          <div style={{ overflow: 'hidden', padding: '4px 12px' }}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 64,
                fontWeight: 600,
                letterSpacing: '-0.03em',
                lineHeight: 1.18,
                color: COLORS.textPrimary,
                transform: `translateY(${interpolate(line1Spring, [0, 1], [82, 0])}px)`,
                opacity: interpolate(line1Spring, [0, 0.45], [0, 1], { extrapolateRight: 'clamp' }),
              }}
            >
              입으로{' '}
              <span style={{ position: 'relative', display: 'inline-block', color: COLORS.accentBright }}>
                말하면서
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 2,
                    height: 3,
                    borderRadius: 2,
                    backgroundColor: COLORS.accent,
                    transformOrigin: 'left center',
                    transform: `scaleX(${highlightSweep})`,
                    opacity: 0.85,
                  }}
                />
              </span>{' '}
              외우는
            </div>
          </div>

          <div style={{ overflow: 'hidden', padding: '4px 12px' }}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 64,
                fontWeight: 600,
                letterSpacing: '-0.03em',
                lineHeight: 1.18,
                color: COLORS.textPrimary,
                transform: `translateY(${interpolate(line2Spring, [0, 1], [82, 0])}px)`,
                opacity: interpolate(line2Spring, [0, 0.45], [0, 1], { extrapolateRight: 'clamp' }),
              }}
            >
              구두 영어 단어장
            </div>
          </div>
        </div>

        {/* Crisp subtitle */}
        <p
          style={{
            marginTop: 26,
            fontFamily: FONTS.sans,
            fontSize: 22,
            fontWeight: 400,
            color: COLORS.textSecondary,
            letterSpacing: '-0.01em',
            transform: `translateY(${interpolate(subSpring, [0, 1], [16, 0])}px)`,
            opacity: interpolate(subSpring, [0, 0.6], [0, 1], { extrapolateRight: 'clamp' }),
          }}
        >
          뜻을 보고 영어로 말하면 브라우저가 바로 채점하고, 끝까지 기억하게 만듭니다.
        </p>
      </div>

      {/* Subtle architectural bottom audio spectrum ribbon */}
      <div
        style={{
          position: 'absolute',
          bottom: 52,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: 7,
          height: 38,
          opacity: ribbonOpacity,
        }}
      >
        {Array.from({ length: ribbonBars }).map((_, i) => {
          const dist = Math.abs(i - (ribbonBars - 1) / 2) / (ribbonBars / 2)
          const env = Math.max(0.08, 1 - dist * dist * 1.15)
          const h =
            4 +
            env *
              30 *
              (0.4 + 0.35 * Math.sin(frame * 0.14 + i * 0.45) + 0.25 * Math.cos(frame * 0.21 - i * 0.72))
          const isCenter = dist < 0.22
          return (
            <div
              key={i}
              style={{
                width: 3,
                height: Math.max(3, h),
                borderRadius: 2,
                backgroundColor: isCenter ? COLORS.accent : 'rgba(237,237,237,0.22)',
              }}
            />
          )
        })}
      </div>
    </div>
  )
}
