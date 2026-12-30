import React from 'react'
import { Check, Mic, Radio, Volume2, ArrowRight } from '../components/Icons'
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import {
  LiveWaveformBars,
  SceneSectionHeader,
  StudioBackdrop,
} from '../components/StudioPrimitives'
import { COLORS, FONTS } from '../theme'

export const Scene4RadioMode: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 125, mass: 0.85 },
  })
  const exit = interpolate(frame, [288, 318], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
  const opacity = Math.min(interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' }), 1 - exit)

  // 4-step automated hands-free broadcast cycle (320 frames = 5.33s)
  // Step 0 (0..78): TTS 읽기 ("유창한, 설득력 있는")
  // Step 1 (78..156): 3 · 2 · 1 카운트다운
  // Step 2 (156..228): 자동 음성 인식 ("eloquent")
  // Step 3 (228..320): 추임새 채점 ("완벽해!") & 다음 단어 자동 전환 ("pragmatic")
  const activeStep = frame < 78 ? 0 : frame < 156 ? 1 : frame < 228 ? 2 : 3
  const countdownNum = frame < 104 ? 3 : frame < 130 ? 2 : 1
  const countdownLocal =
    frame < 104 ? frame - 78 : frame < 130 ? frame - 104 : frame - 130
  const countdownPunch = spring({
    frame: Math.max(0, countdownLocal),
    fps,
    config: { damping: 12, stiffness: 240, mass: 0.6 },
  })

  const spokenWord = 'eloquent'
  const spokenChars =
    frame < 170
      ? 0
      : Math.min(spokenWord.length, Math.floor(interpolate(frame, [170, 214], [0, spokenWord.length + 0.9])))

  const stepProgress = interpolate(frame, [0, 260], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const steps = [
    {
      num: '01',
      title: '문제 자동 읽기',
      sub: '한국어 뜻 / 원어민 TTS',
      icon: Volume2,
    },
    {
      num: '02',
      title: '3·2·1 카운트다운',
      sub: '생각할 시간 확보',
      icon: Radio,
    },
    {
      num: '03',
      title: '자동 마이크 인식',
      sub: '키보드 터치 제로',
      icon: Mic,
    },
    {
      num: '04',
      title: '음성 추임새 & 넘김',
      sub: '다음 단어로 자연 전환',
      icon: Check,
    },
  ]

  // Concentric studio radio pulse rings
  const ringPhases = [0, 0.33, 0.66]

  const cardSwapSpring = spring({
    frame: Math.max(0, frame - 275),
    fps,
    config: { damping: 16, stiffness: 140 },
  })
  const showNextWord = frame >= 275

  return (
    <div style={{ position: 'absolute', inset: 0, opacity }}>
      <StudioBackdrop accentX={50} accentY={48} accentIntensity={0.15} />

      {/* Header */}
      <div style={{ position: 'absolute', top: 56, left: 88, zIndex: 5 }}>
        <SceneSectionHeader
          index="03"
          kicker="HANDS-FREE RADIO MODE"
          title="손 대지 않고, 라디오처럼 듣다 말하기"
          localFrame={frame}
        />
      </div>

      {/* Top right ON AIR badge */}
      <div
        style={{
          position: 'absolute',
          top: 76,
          right: 88,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '10px 18px',
          borderRadius: 999,
          border: `1px solid ${COLORS.accentBorder}`,
          backgroundColor: COLORS.accentSoft,
          fontFamily: FONTS.mono,
          fontSize: 14,
          fontWeight: 500,
          color: COLORS.accentBright,
          opacity: enter,
        }}
      >
        <span
          style={{
            width: 9,
            height: 9,
            borderRadius: '50%',
            backgroundColor: COLORS.accent,
            boxShadow: `0 0 12px ${COLORS.accent}`,
            opacity: 0.55 + 0.45 * Math.sin(frame * 0.22),
          }}
        />
        ON AIR · RADIO LOOP
      </div>

      {/* Center Stage: Broadcast Studio Dial + Active Card */}
      <div
        style={{
          position: 'absolute',
          top: 215,
          left: 88,
          right: 88,
          bottom: 72,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px) scale(${1 - exit * 0.03})`,
        }}
      >
        {/* Main Studio Console Stage */}
        <div
          style={{
            position: 'relative',
            borderRadius: 26,
            border: `1px solid ${COLORS.borderStrong}`,
            backgroundColor: COLORS.bgCard,
            height: 495,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 36px 96px rgba(0,0,0,0.62)',
          }}
        >
          {/* Animated concentric studio soundwave rings behind center */}
          {ringPhases.map((phase, idx) => {
            const p = ((frame * 0.011 + phase) % 1)
            const rSize = 210 + p * 440
            const rOpacity = (1 - p) * (activeStep === 3 ? 0.2 : 0.26)
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  width: rSize,
                  height: rSize,
                  borderRadius: '50%',
                  border: `1px solid ${
                    activeStep === 3 ? COLORS.positive : COLORS.accent
                  }`,
                  opacity: rOpacity,
                  pointerEvents: 'none',
                }}
              />
            )
          })}

          {/* Subtle top metadata strip inside console */}
          <div
            style={{
              position: 'absolute',
              top: 24,
              left: 34,
              right: 34,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontFamily: FONTS.mono,
              fontSize: 13,
              color: COLORS.textMuted,
            }}
          >
            <span>MODE: KO → EN · HANDS-FREE</span>
            <span style={{ color: COLORS.accent }}>COMBO {activeStep === 3 ? '4연속' : '3연속'}</span>
          </div>

          {/* Prompt Text */}
          <div style={{ position: 'relative', zIndex: 2, textAlign: 'center' }}>
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 52,
                fontWeight: 600,
                letterSpacing: '-0.025em',
                color: COLORS.textPrimary,
                transform: showNextWord
                  ? `translateY(${interpolate(cardSwapSpring, [0, 1], [22, 0])}px)`
                  : 'translateY(0)',
                opacity: showNextWord ? cardSwapSpring : 1,
              }}
            >
              {showNextWord ? '실용적인, 현실적인' : '유창한, 설득력 있는'}
            </div>
            <div
              style={{
                marginTop: 8,
                fontFamily: FONTS.mono,
                fontSize: 14,
                color: COLORS.textMuted,
              }}
            >
              {showNextWord
                ? '다음 단어로 자동 전환됨 · TTS 대기 중'
                : activeStep === 0
                  ? 'TTS 음성으로 문제를 읽는 중...'
                  : activeStep === 1
                    ? `${countdownNum}초 후 자동으로 마이크가 열립니다`
                    : activeStep === 2
                      ? '자동 음성 인식 중'
                      : '정답 통과 — 1.2초 후 다음 단어로 이동'}
            </div>
          </div>

          {/* Center Morphing Indicator */}
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              marginTop: 34,
              width: activeStep === 2 ? 240 : 124,
              height: 124,
              borderRadius: 999,
              border: `1.5px solid ${
                activeStep === 3
                  ? COLORS.positiveBorder
                  : COLORS.accent
              }`,
              backgroundColor:
                activeStep === 3 ? COLORS.positiveSoft : COLORS.accentSoft,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow:
                activeStep === 3
                  ? '0 0 46px rgba(76,195,138,0.25)'
                  : '0 0 46px rgba(224,138,60,0.24)',
            }}
          >
            {activeStep === 0 && (
              <LiveWaveformBars
                frame={frame}
                bars={6}
                width={56}
                height={42}
                color={COLORS.accentBright}
                energy={0.85}
              />
            )}
            {activeStep === 1 && (
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 52,
                  fontWeight: 600,
                  color: COLORS.accentBright,
                  display: 'inline-block',
                  transform: `scale(${interpolate(countdownPunch, [0, 1], [1.35, 1])})`,
                }}
              >
                {countdownNum}
              </span>
            )}
            {activeStep === 2 && (
              <LiveWaveformBars
                frame={frame}
                bars={18}
                width={170}
                height={48}
                color={COLORS.accent}
                energy={1.05}
              />
            )}
            {activeStep === 3 && (
              <Check size={46} color={COLORS.positive} strokeWidth={2.2} />
            )}
          </div>

          {/* 3-segment countdown bar OR recognized speech */}
          <div style={{ position: 'relative', zIndex: 2, marginTop: 22, minHeight: 36, display: 'flex', alignItems: 'center' }}>
            {activeStep === 1 ? (
              <div style={{ display: 'flex', gap: 8, width: 170 }}>
                {[3, 2, 1].map((n) => (
                  <div
                    key={n}
                    style={{
                      flex: 1,
                      height: 5,
                      borderRadius: 999,
                      backgroundColor: countdownNum >= n ? COLORS.accent : COLORS.bgRaised,
                    }}
                  />
                ))}
              </div>
            ) : activeStep === 2 ? (
              <span style={{ fontFamily: FONTS.mono, fontSize: 22, color: COLORS.textPrimary }}>
                {spokenChars > 0 ? `“${spokenWord.slice(0, spokenChars)}”` : '듣고 있어...'}
              </span>
            ) : activeStep === 3 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 18, fontWeight: 600, color: COLORS.positive }}>
                  “완벽해! 다음 단어!”
                </span>
                <span style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.textSecondary }}>
                  eloquent · 0.91s
                </span>
              </div>
            ) : (
              <span style={{ fontSize: 15, color: COLORS.accentBright }}>
                🔊 “유창한, 설득력 있는”
              </span>
            )}
          </div>
        </div>

        {/* Bottom 4-Step Automated Pipeline Strip */}
        <div style={{ position: 'relative' }}>
          {/* Connecting progress rail */}
          <div
            style={{
              position: 'relative',
              height: 3,
              backgroundColor: COLORS.borderHairline,
              borderRadius: 999,
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${stepProgress * 100}%`,
                borderRadius: 999,
                backgroundColor: COLORS.accent,
                boxShadow: '0 0 12px rgba(224,138,60,0.55)',
              }}
            />
          </div>

          <div
            style={{
              paddingTop: 20,
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 18,
            }}
          >
            {steps.map((st, idx) => {
              const Icon = st.icon
              const isCurrent = activeStep === idx
              const isDone = activeStep > idx
              return (
                <div
                  key={st.num}
                  style={{
                    borderRadius: 16,
                    padding: '18px 20px',
                    border: `1px solid ${
                      isCurrent
                        ? COLORS.accentBorder
                        : isDone
                          ? COLORS.positiveBorder
                          : COLORS.borderHairline
                    }`,
                    backgroundColor: isCurrent
                      ? COLORS.accentSoft
                      : isDone
                        ? 'rgba(76, 195, 138, 0.06)'
                        : COLORS.bgCard,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 11,
                        backgroundColor: isCurrent
                          ? COLORS.accent
                          : isDone
                            ? COLORS.positiveSoft
                            : COLORS.bgRaised,
                        color: isCurrent
                          ? '#111112'
                          : isDone
                            ? COLORS.positive
                            : COLORS.textSecondary,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={19} strokeWidth={1.8} />
                    </div>
                    <div>
                      <div
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 11,
                          color: isCurrent ? COLORS.accentBright : COLORS.textMuted,
                        }}
                      >
                        STEP {st.num}
                      </div>
                      <div
                        style={{
                          marginTop: 2,
                          fontSize: 16,
                          fontWeight: 600,
                          color: isCurrent || isDone ? COLORS.textPrimary : COLORS.textSecondary,
                        }}
                      >
                        {st.title}
                      </div>
                      <div style={{ fontSize: 12, color: COLORS.textMuted }}>{st.sub}</div>
                    </div>
                  </div>
                  {idx < 3 && (
                    <ArrowRight
                      size={16}
                      color={isCurrent ? COLORS.accent : COLORS.borderStrong}
                      strokeWidth={1.5}
                    />
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
