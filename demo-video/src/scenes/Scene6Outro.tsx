import React from 'react'
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { GooseRigCard, type GooseKeyframe } from '../components/GooseRig'
import { BrandMark, StudioBackdrop } from '../components/StudioPrimitives'
import { COLORS, FONTS } from '../theme'

const FEATURES = [
  '실시간 음성 채점',
  '라디오 모드',
  '오답 자동 재도전',
  '거위 코치',
  'Gemini AI 단어 추출',
]

export const Scene6Outro: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120, mass: 0.9 },
  })
  const fadeOut = interpolate(frame, [195, 224], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })

  const headlineSpring = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 18, stiffness: 135 },
  })

  const gooseKeyframes: GooseKeyframe[] = [
    { frame: 0, pose: 'calm', lookX: 0, lookY: 0 },
    { frame: 28, pose: 'happy', speaking: true, lookX: 0, lookY: 0 },
    { frame: 140, pose: 'calm', speaking: false, lookX: 0, lookY: 0 },
  ]

  return (
    <div style={{ position: 'absolute', inset: 0, opacity: fadeOut }}>
      <StudioBackdrop accentX={50} accentY={45} accentIntensity={0.16} />

      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${interpolate(enter, [0, 1], [0.95, 1])})`,
          opacity: interpolate(frame, [0, 22], [0, 1], { extrapolateRight: 'clamp' }),
        }}
      >
        {/* Brand + Goose Duo Lockup */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 44,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 19,
                  backgroundColor: COLORS.bgCard,
                  border: `1px solid ${COLORS.borderStrong}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 20px 48px rgba(0,0,0,0.55)',
                }}
              >
                <BrandMark size={38} animate frameOffset={0} />
              </div>
              <span
                style={{
                  fontFamily: FONTS.sans,
                  fontSize: 72,
                  fontWeight: 700,
                  letterSpacing: '-0.04em',
                  color: COLORS.textPrimary,
                }}
              >
                AirVoca
              </span>
            </div>

            <div
              style={{
                marginTop: 26,
                fontFamily: FONTS.sans,
                fontSize: 42,
                fontWeight: 600,
                letterSpacing: '-0.03em',
                lineHeight: 1.24,
                color: COLORS.textPrimary,
                transform: `translateY(${interpolate(headlineSpring, [0, 1], [22, 0])}px)`,
                opacity: headlineSpring,
              }}
            >
              눈이 아니라,{' '}
              <span style={{ color: COLORS.accentBright }}>입으로 기억하는</span>
              <br />
              영어 단어장
            </div>
          </div>

          <div
            style={{
              transform: `translateY(${interpolate(enter, [0, 1], [24, 0])}px)`,
            }}
          >
            <GooseRigCard
              frame={frame}
              fps={fps}
              keyframes={gooseKeyframes}
              bubbleText="오늘 20단어, 바로 시작해볼까?"
              bubbleTone="accent"
              width={206}
              height={216}
            />
          </div>
        </div>

        {/* Clean Feature Pills */}
        <div
          style={{
            marginTop: 52,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {FEATURES.map((feat, i) => {
            const pSpring = spring({
              frame: Math.max(0, frame - 42 - i * 6),
              fps,
              config: { damping: 17, stiffness: 155 },
            })
            return (
              <span
                key={feat}
                style={{
                  padding: '9px 18px',
                  borderRadius: 999,
                  border: `1px solid ${i === 0 ? COLORS.accentBorder : COLORS.borderStrong}`,
                  backgroundColor: i === 0 ? COLORS.accentSoft : COLORS.bgCard,
                  fontFamily: FONTS.sans,
                  fontSize: 15,
                  fontWeight: 500,
                  color: i === 0 ? COLORS.accentBright : COLORS.textSecondary,
                  opacity: pSpring,
                  transform: `translateY(${interpolate(pSpring, [0, 1], [14, 0])}px)`,
                }}
              >
                {feat}
              </span>
            )
          })}
        </div>

        {/* Minimal Footer */}
        <div
          style={{
            marginTop: 48,
            fontFamily: FONTS.mono,
            fontSize: 13,
            letterSpacing: '0.08em',
            color: COLORS.textMuted,
            opacity: interpolate(frame, [72, 100], [0, 0.85], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          WEB SPEECH API · REACT · GEMINI AI
        </div>
      </div>
    </div>
  )
}
