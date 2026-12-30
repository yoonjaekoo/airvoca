import React from 'react'
import { Check, ImagePlus, Sparkles, Volume2 } from '../components/Icons'
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { GooseRigCard, type GooseKeyframe } from '../components/GooseRig'
import {
  SceneSectionHeader,
  StudioBackdrop,
} from '../components/StudioPrimitives'
import { COLORS, FONTS } from '../theme'

const EXTRACTED_WORDS = [
  { word: 'meticulous', meanings: '꼼꼼한, 세심한, 치밀한', triggerFrame: 78 },
  { word: 'ephemeral', meanings: '일시적인, 덧없는', triggerFrame: 102 },
  { word: 'ubiquitous', meanings: '어디에나 있는, 편재하는', triggerFrame: 126 },
  { word: 'coherent', meanings: '일관성 있는, 논리적인', triggerFrame: 150 },
]

export const Scene5GeminiExtract: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 125, mass: 0.85 },
  })
  const exit = interpolate(frame, [252, 282], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
  const opacity = Math.min(interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' }), 1 - exit)

  // Laser scanline sweep from frame 35 to 175
  const scanProgress = interpolate(frame, [35, 175], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.quad),
  })
  const isScanning = frame >= 35 && frame <= 178
  const extractedCount = EXTRACTED_WORDS.filter((w) => frame >= w.triggerFrame).length
  const isDone = frame >= 175

  const gooseKeyframes: GooseKeyframe[] = [
    { frame: 0, pose: 'curious', lookX: -0.4, lookY: -0.1 },
    { frame: 175, pose: 'alert', speaking: true, lookX: -0.25, lookY: 0 },
    { frame: 230, pose: 'happy', speaking: false, lookX: -0.1, lookY: 0 },
  ]

  return (
    <div style={{ position: 'absolute', inset: 0, opacity }}>
      <StudioBackdrop
        accentX={62}
        accentY={50}
        accentIntensity={0.14}
        tintColor={isDone ? '76, 195, 138' : '224, 138, 60'}
      />

      <div style={{ position: 'absolute', top: 56, left: 88, zIndex: 5 }}>
        <SceneSectionHeader
          index="04"
          kicker="GEMINI AI EXTRACTION"
          title="사진·지문 한 장으로 바로 단어장 완성"
          localFrame={frame}
        />
      </div>

      {/* Two-panel Extraction Flow */}
      <div
        style={{
          position: 'absolute',
          top: 214,
          left: 88,
          right: 88,
          display: 'grid',
          gridTemplateColumns: '0.92fr 1.08fr',
          gap: 44,
          alignItems: 'stretch',
          transform: `translateY(${interpolate(enter, [0, 1], [32, 0])}px) scale(${1 - exit * 0.03})`,
        }}
      >
        {/* Left: Input Photo / Passage Card with Laser Scan */}
        <div
          style={{
            position: 'relative',
            borderRadius: 24,
            border: `1px solid ${isScanning ? COLORS.accentBorder : COLORS.borderStrong}`,
            backgroundColor: COLORS.bgCard,
            padding: '28px 32px',
            overflow: 'hidden',
            boxShadow: '0 32px 84px rgba(0,0,0,0.58)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            minHeight: 540,
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 22,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    backgroundColor: COLORS.accentSoft,
                    border: `1px solid ${COLORS.accentBorder}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: COLORS.accent,
                  }}
                >
                  <ImagePlus size={17} strokeWidth={1.7} />
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: COLORS.textPrimary }}>
                    교재 사진 / 영어 지문
                  </div>
                  <div style={{ fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted }}>
                    IMG_VOCAB_PAGE.JPG
                  </div>
                </div>
              </div>

              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 11px',
                  borderRadius: 8,
                  backgroundColor: isDone ? COLORS.positiveSoft : COLORS.accentSoft,
                  border: `1px solid ${isDone ? COLORS.positiveBorder : COLORS.accentBorder}`,
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  color: isDone ? COLORS.positive : COLORS.accentBright,
                }}
              >
                <Sparkles size={13} strokeWidth={1.8} />
                {isDone ? 'EXTRACTED' : 'GEMINI SCANNING'}
              </span>
            </div>

            {/* Stylized reading page */}
            <div
              style={{
                position: 'relative',
                borderRadius: 16,
                border: `1px solid ${COLORS.borderHairline}`,
                backgroundColor: COLORS.bgDeep,
                padding: '28px 28px',
                fontFamily: FONTS.sans,
                fontSize: 20,
                lineHeight: 1.95,
                color: COLORS.textSecondary,
                overflow: 'hidden',
              }}
            >
              <p style={{ margin: 0 }}>
                Great craftsmanship demands{' '}
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: 6,
                    backgroundColor: frame >= 70 ? COLORS.accentSoft : 'transparent',
                    border: `1px solid ${frame >= 70 ? COLORS.accentBorder : 'transparent'}`,
                    color: frame >= 70 ? COLORS.accentBright : COLORS.textPrimary,
                    fontWeight: 600,
                    fontFamily: FONTS.mono,
                    fontSize: 18,
                  }}
                >
                  meticulous
                </span>{' '}
                attention to subtle detail. While trends are often{' '}
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: 6,
                    backgroundColor: frame >= 94 ? COLORS.accentSoft : 'transparent',
                    border: `1px solid ${frame >= 94 ? COLORS.accentBorder : 'transparent'}`,
                    color: frame >= 94 ? COLORS.accentBright : COLORS.textPrimary,
                    fontWeight: 600,
                    fontFamily: FONTS.mono,
                    fontSize: 18,
                  }}
                >
                  ephemeral
                </span>
                , clear voice interfaces have become{' '}
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: 6,
                    backgroundColor: frame >= 118 ? COLORS.accentSoft : 'transparent',
                    border: `1px solid ${frame >= 118 ? COLORS.accentBorder : 'transparent'}`,
                    color: frame >= 118 ? COLORS.accentBright : COLORS.textPrimary,
                    fontWeight: 600,
                    fontFamily: FONTS.mono,
                    fontSize: 18,
                  }}
                >
                  ubiquitous
                </span>{' '}
                across daily study routines, creating a{' '}
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: 6,
                    backgroundColor: frame >= 142 ? COLORS.accentSoft : 'transparent',
                    border: `1px solid ${frame >= 142 ? COLORS.accentBorder : 'transparent'}`,
                    color: frame >= 142 ? COLORS.accentBright : COLORS.textPrimary,
                    fontWeight: 600,
                    fontFamily: FONTS.mono,
                    fontSize: 18,
                  }}
                >
                  coherent
                </span>{' '}
                way to retain vocabulary.
              </p>

              {/* Glowing Amber Laser Scanline */}
              {isScanning && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: `${scanProgress * 100}%`,
                    height: 3,
                    background: `linear-gradient(90deg, transparent, ${COLORS.accentBright}, transparent)`,
                    boxShadow: `0 0 24px 6px rgba(224,138,60,0.45)`,
                  }}
                />
              )}
            </div>
          </div>

          {/* Live AI Extraction Pipeline Status Panel (fills lower half cleanly) */}
          <div
            style={{
              marginTop: 22,
              borderRadius: 16,
              border: `1px solid ${COLORS.borderHairline}`,
              backgroundColor: COLORS.bgDeep,
              padding: '18px 22px',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: COLORS.textPrimary }}>
                AI 단어 추출 파이프라인
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  color: isDone ? COLORS.positive : COLORS.accentBright,
                }}
              >
                {Math.round(scanProgress * 100)}%
              </span>
            </div>

            <div
              style={{
                height: 5,
                borderRadius: 999,
                backgroundColor: COLORS.bgRaised,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${scanProgress * 100}%`,
                  backgroundColor: isDone ? COLORS.positive : COLORS.accent,
                  borderRadius: 999,
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {[
                { label: '핵심 어휘 인식', done: frame >= 68 },
                { label: '한국어 뜻 매칭', done: frame >= 120 },
                { label: '중복 단어 필터', done: frame >= 165 },
              ].map((step) => (
                <div
                  key={step.label}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: `1px solid ${step.done ? COLORS.positiveBorder : COLORS.borderHairline}`,
                    backgroundColor: step.done ? COLORS.positiveSoft : COLORS.bgCard,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 12,
                    fontWeight: 500,
                    color: step.done ? COLORS.positive : COLORS.textMuted,
                  }}
                >
                  <Check size={13} strokeWidth={2.2} />
                  <span>{step.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              marginTop: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 13,
              color: COLORS.textMuted,
              fontFamily: FONTS.mono,
            }}
          >
            <span>MODEL: GEMINI-2.5-FLASH</span>
            <span style={{ color: isDone ? COLORS.positive : COLORS.accentBright }}>
              {extractedCount} / 4 TOKENS PARSED
            </span>
          </div>
        </div>

        {/* Right: AirVoca Deck Receiving Extracted Words */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div
            style={{
              borderRadius: 24,
              border: `1px solid ${COLORS.borderStrong}`,
              backgroundColor: COLORS.bgCard,
              padding: '26px 30px',
              boxShadow: '0 32px 84px rgba(0,0,0,0.58)',
              flex: 1,
            }}
          >
            {/* Deck Tabs */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 20,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    padding: '6px 13px',
                    borderRadius: 9,
                    border: `1px solid ${COLORS.borderHairline}`,
                    backgroundColor: COLORS.bgDeep,
                    fontSize: 13,
                    color: COLORS.textMuted,
                  }}
                >
                  기본 단어장 10
                </span>
                <span
                  style={{
                    padding: '6px 13px',
                    borderRadius: 9,
                    border: `1px solid ${COLORS.accentBorder}`,
                    backgroundColor: COLORS.accentSoft,
                    fontSize: 13,
                    fontWeight: 600,
                    color: COLORS.accentBright,
                  }}
                >
                  토익 필수 900 · {20 + extractedCount}
                </span>
              </div>

              {isDone && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    color: COLORS.positive,
                  }}
                >
                  <Check size={15} strokeWidth={2.2} />
                  4개 추가 완료
                </span>
              )}
            </div>

            {/* Cascading Word Rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {EXTRACTED_WORDS.map((item) => {
                const rowSpring = spring({
                  frame: Math.max(0, frame - item.triggerFrame),
                  fps,
                  config: { damping: 16, stiffness: 165, mass: 0.75 },
                })
                const visible = frame >= item.triggerFrame
                return (
                  <div
                    key={item.word}
                    style={{
                      borderRadius: 14,
                      border: `1px solid ${COLORS.borderHairline}`,
                      backgroundColor: COLORS.bgDeep,
                      padding: '16px 20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      opacity: visible ? rowSpring : 0,
                      transform: `translateX(${visible ? interpolate(rowSpring, [0, 1], [-24, 0]) : -24}px)`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 20,
                          fontWeight: 600,
                          color: COLORS.textPrimary,
                          minWidth: 145,
                        }}
                      >
                        {item.word}
                      </span>
                      <span style={{ fontSize: 16, color: COLORS.textSecondary }}>
                        {item.meanings}
                      </span>
                    </div>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        backgroundColor: COLORS.bgRaised,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: COLORS.textSecondary,
                      }}
                    >
                      <Volume2 size={15} strokeWidth={1.6} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Goose Coach reaction bottom right */}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <GooseRigCard
              frame={frame}
              fps={fps}
              keyframes={gooseKeyframes}
              bubbleText={
                isDone
                  ? '4개 뽑아왔어! 바로 테스트해 볼래?'
                  : 'Gemini가 핵심 단어 찾는 중...'
              }
              bubbleTone={isDone ? 'positive' : 'accent'}
              width={186}
              height={194}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
