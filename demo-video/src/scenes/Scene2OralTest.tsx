import React from 'react'
import { Check, HelpCircle, MessageSquare, Mic, Radio, Volume2, ArrowRight } from '../components/Icons'
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { GooseRigCard, type GooseKeyframe } from '../components/GooseRig'
import {
  AppHeaderBar,
  Keycap,
  LiveWaveformBars,
  SceneSectionHeader,
  StudioBackdrop,
} from '../components/StudioPrimitives'
import { COLORS, FONTS } from '../theme'

export const Scene2OralTest: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  // Scene entrance & exit
  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 120, mass: 0.9 },
  })
  const exit = interpolate(frame, [420, 452], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
  const opacity = Math.min(interpolate(frame, [0, 22], [0, 1], { extrapolateRight: 'clamp' }), 1 - exit)

  // Local choreography milestones (total 455 frames = 7.58s)
  // 0..78: Idle prompt "우연한 행운, 뜻밖의 행운"
  // 78..94: Space key presses
  // 88..248: Listening state (morphs to wide amber pill + live waveform)
  // 138..205: Speech transcript types out: "serendipity"
  // 248..455: Exact match! Morphs to green Check, combo 2 -> 3, progress bar advances, banter rises, Goose headbangs!
  const isSpacePressed = frame >= 78 && frame <= 95
  const isListening = frame >= 88 && frame < 248
  const isResult = frame >= 248

  const morphProgress = spring({
    frame: Math.max(0, frame - 88),
    fps,
    config: { damping: 15, stiffness: 160, mass: 0.8 },
  })
  const unmorphProgress = spring({
    frame: Math.max(0, frame - 248),
    fps,
    config: { damping: 15, stiffness: 170, mass: 0.8 },
  })

  const micWidth = isResult
    ? interpolate(unmorphProgress, [0, 1], [228, 112])
    : isListening
      ? interpolate(morphProgress, [0, 1], [112, 228])
      : 112

  // Typed transcript
  const fullWord = 'serendipity'
  const charsShown =
    frame < 138
      ? 0
      : Math.min(fullWord.length, Math.floor(interpolate(frame, [138, 206], [0, fullWord.length + 0.9])))
  const transcript = fullWord.slice(0, charsShown)

  // Result animations
  const resultSpring = spring({
    frame: Math.max(0, frame - 248),
    fps,
    config: { damping: 15, stiffness: 175, mass: 0.75 },
  })
  const banterSpring = spring({
    frame: Math.max(0, frame - 258),
    fps,
    config: { damping: 16, stiffness: 145, mass: 0.85 },
  })
  const comboBump = spring({
    frame: Math.max(0, frame - 250),
    fps,
    config: { damping: 10, stiffness: 220, mass: 0.6 },
  })

  const comboValue = isResult ? 3 : 2
  const masteredCount = isResult ? 5 : 4
  const progressScale = isResult
    ? interpolate(resultSpring, [0, 1], [4 / 20, 5 / 20])
    : 4 / 20

  // Subtle cinematic camera dolly-in during listening -> settle on result
  const cameraScale =
    interpolate(enter, [0, 1], [0.95, 1.0]) +
    interpolate(frame, [88, 180, 248, 300], [0, 0.032, 0.032, 0.012], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) -
    exit * 0.03

  const cameraRotateX = interpolate(enter, [0, 1], [5, 0])

  const gooseKeyframes: GooseKeyframe[] = [
    { frame: 0, pose: 'neutral', lookX: -0.35, lookY: -0.1 },
    { frame: 88, pose: 'curious', lookX: -0.45, lookY: -0.15 },
    { frame: 248, pose: 'happy', speaking: true, lookX: -0.2, lookY: -0.05 },
    { frame: 380, pose: 'happy', speaking: false, lookX: -0.15, lookY: 0 },
  ]

  const gooseBubble =
    frame >= 252
      ? '오 바로 나왔네! 3연속 콤보!'
      : frame >= 92
        ? '듣고 있어...'
        : null

  return (
    <div style={{ position: 'absolute', inset: 0, opacity }}>
      <StudioBackdrop
        accentX={48}
        accentY={52}
        accentIntensity={isListening ? 0.16 : isResult ? 0.13 : 0.1}
        tintColor={isResult ? '76, 195, 138' : '224, 138, 60'}
      />

      {/* Top left chapter heading */}
      <div style={{ position: 'absolute', top: 56, left: 88, zIndex: 5 }}>
        <SceneSectionHeader
          index="01"
          kicker="VOICE GRADING"
          title="뜻을 보고 말하면, 즉시 채점"
          localFrame={frame}
        />
      </div>

      {/* Main App Window Showcase */}
      <div
        style={{
          position: 'absolute',
          top: 196,
          left: 88,
          right: 368,
          perspective: 1400,
        }}
      >
        <div
          style={{
            transform: `translateY(${interpolate(enter, [0, 1], [38, 0])}px) rotateX(${cameraRotateX}deg) scale(${cameraScale})`,
            transformOrigin: 'center top',
            borderRadius: 24,
            overflow: 'hidden',
            border: `1px solid ${COLORS.borderStrong}`,
            backgroundColor: COLORS.bgPage,
            boxShadow: '0 40px 100px rgba(0,0,0,0.68), 0 0 0 1px rgba(255,255,255,0.03) inset',
          }}
        >
          <AppHeaderBar activeTab="test" wordCount={24} geminiOn />

          <div style={{ padding: '26px 40px 34px' }}>
            {/* Top session bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 14 }}>
                <span style={{ fontWeight: 600, color: COLORS.textPrimary }}>오늘의 20단어</span>
                <span style={{ fontFamily: FONTS.mono, color: COLORS.textMuted }}>
                  {masteredCount} / 20
                </span>
                <span style={{ fontFamily: FONTS.mono, color: COLORS.textSecondary }}>
                  정답률 94%
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div
                  style={{
                    display: 'inline-flex',
                    padding: 3,
                    borderRadius: 9,
                    border: `1px solid ${COLORS.borderHairline}`,
                    backgroundColor: COLORS.bgDeep,
                    fontSize: 13,
                    fontWeight: 500,
                  }}
                >
                  <span
                    style={{
                      padding: '4px 11px',
                      borderRadius: 6,
                      backgroundColor: COLORS.bgRaised,
                      color: COLORS.textPrimary,
                    }}
                  >
                    한→영
                  </span>
                  <span style={{ padding: '4px 11px', color: COLORS.textMuted }}>영→한</span>
                </div>

                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 11px',
                    borderRadius: 9,
                    border: `1px solid ${COLORS.borderStrong}`,
                    backgroundColor: COLORS.bgRaised,
                    fontSize: 13,
                    color: COLORS.textPrimary,
                  }}
                >
                  <Volume2 size={14} strokeWidth={1.6} />
                  자동 발음
                </div>

                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 11px',
                    borderRadius: 9,
                    border: `1px solid ${COLORS.borderHairline}`,
                    fontSize: 13,
                    color: COLORS.textSecondary,
                  }}
                >
                  <Radio size={14} strokeWidth={1.6} />
                  라디오 모드
                </div>
              </div>
            </div>

            {/* Progress bar */}
            <div
              style={{
                height: 5,
                width: '100%',
                borderRadius: 999,
                backgroundColor: COLORS.bgRaised,
                overflow: 'hidden',
                marginBottom: 22,
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: '100%',
                  transformOrigin: 'left center',
                  transform: `scaleX(${progressScale})`,
                  backgroundColor: COLORS.accent,
                }}
              />
            </div>

            {/* Main Studio Stage Card */}
            <div
              style={{
                borderRadius: 20,
                border: `1px solid ${COLORS.borderHairline}`,
                backgroundColor: COLORS.bgCard,
                padding: '28px 40px 30px',
              }}
            >
              {/* Combo row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                  <span style={{ fontSize: 13, color: COLORS.textMuted }}>콤보</span>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 24,
                      fontWeight: 600,
                      color: COLORS.accent,
                      display: 'inline-block',
                      transform: isResult
                        ? `scale(${interpolate(comboBump, [0, 0.5, 1], [1, 1.32, 1])})`
                        : 'scale(1)',
                    }}
                  >
                    {comboValue}
                  </span>
                  <span style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.textMuted }}>
                    최고 14
                  </span>
                  {isResult && (
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 12,
                        padding: '3px 8px',
                        borderRadius: 6,
                        border: `1px solid ${COLORS.accentBorder}`,
                        backgroundColor: COLORS.accentSoft,
                        color: COLORS.accent,
                        transform: `scale(${interpolate(resultSpring, [0, 1], [0.7, 1])})`,
                        opacity: resultSpring,
                      }}
                    >
                      3연속
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '5px 11px',
                      borderRadius: 8,
                      border: `1px solid ${COLORS.borderHairline}`,
                      backgroundColor: COLORS.bgRaised,
                      fontSize: 12,
                      color: COLORS.textSecondary,
                    }}
                  >
                    <Volume2 size={14} strokeWidth={1.5} />
                    발음 듣기
                    <Keycap>R</Keycap>
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '5px 11px',
                      borderRadius: 8,
                      border: `1px solid ${COLORS.borderHairline}`,
                      fontSize: 12,
                      color: COLORS.textMuted,
                    }}
                  >
                    <HelpCircle size={14} strokeWidth={1.5} />
                    모르겠어
                    <Keycap>H</Keycap>
                  </span>
                </div>
              </div>

              {/* Prompt Meaning */}
              <div
                style={{
                  marginTop: 26,
                  textAlign: 'center',
                  fontFamily: FONTS.sans,
                  fontSize: 44,
                  fontWeight: 600,
                  letterSpacing: '-0.025em',
                  color: COLORS.textPrimary,
                }}
              >
                우연한 행운, 뜻밖의 행운
              </div>

              {/* Center Morphing Studio Mic Button */}
              <div
                style={{
                  marginTop: 30,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: micWidth,
                    height: 112,
                    borderRadius: 999,
                    border: `1.5px solid ${
                      isResult
                        ? COLORS.positiveBorder
                        : isListening
                          ? COLORS.accent
                          : COLORS.borderStrong
                    }`,
                    backgroundColor: isResult
                      ? COLORS.positiveSoft
                      : isListening
                        ? COLORS.accentSoft
                        : COLORS.bgRaised,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: isListening
                      ? '0 0 42px rgba(224,138,60,0.22)'
                      : isResult
                        ? '0 0 42px rgba(76,195,138,0.2)'
                        : '0 10px 28px rgba(0,0,0,0.35)',
                  }}
                >
                  {/* Outer halo ring */}
                  <div
                    style={{
                      position: 'absolute',
                      inset: -10,
                      borderRadius: 999,
                      border: `1px solid ${
                        isResult
                          ? COLORS.positiveBorder
                          : isListening
                            ? COLORS.accentBorder
                            : COLORS.borderHairline
                      }`,
                      transform: isListening
                        ? `scale(${1 + 0.03 * Math.sin(frame * 0.2)})`
                        : 'scale(1)',
                      opacity: isListening ? 0.9 : 0.7,
                    }}
                  />

                  {!isListening && !isResult && (
                    <Mic size={34} color={COLORS.textPrimary} strokeWidth={1.6} />
                  )}

                  {isListening && (
                    <LiveWaveformBars
                      frame={frame}
                      bars={18}
                      width={162}
                      height={46}
                      color={COLORS.accent}
                      energy={frame >= 134 && frame <= 215 ? 1.05 : 0.35}
                    />
                  )}

                  {isResult && (
                    <div
                      style={{
                        transform: `scale(${interpolate(resultSpring, [0, 0.5, 1], [0.6, 1.12, 1])})`,
                      }}
                    >
                      <Check size={40} color={COLORS.positive} strokeWidth={2.1} />
                    </div>
                  )}
                </div>

                {/* Status label */}
                <div
                  style={{
                    marginTop: 18,
                    fontSize: 15,
                    color: isResult
                      ? COLORS.positive
                      : isListening
                        ? COLORS.accentBright
                        : COLORS.textSecondary,
                    fontWeight: 500,
                  }}
                >
                  {isResult
                    ? '통과'
                    : isListening
                      ? '듣고 있어 — 영어 단어를 말해봐'
                      : 'Space를 눌러 영어 단어 말하기'}
                </div>

                {/* Live transcript slot */}
                <div
                  style={{
                    marginTop: 8,
                    minHeight: 30,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {transcript ? (
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 21,
                        fontWeight: 500,
                        color: COLORS.textPrimary,
                        letterSpacing: '0.01em',
                      }}
                    >
                      “{transcript}”
                    </span>
                  ) : (
                    <span style={{ fontSize: 13, color: COLORS.textMuted }}>
                      {isListening ? '음성 인식 중...' : '인식 대기 중'}
                    </span>
                  )}
                </div>
              </div>

              {/* Banter Feedback Card */}
              <div
                style={{
                  marginTop: 22,
                  minHeight: 92,
                  opacity: isResult ? banterSpring : 0,
                  transform: `translateY(${isResult ? interpolate(banterSpring, [0, 1], [16, 0]) : 16}px) scale(${isResult ? interpolate(banterSpring, [0, 1], [0.97, 1]) : 0.97})`,
                }}
              >
                <div
                  style={{
                    borderRadius: 15,
                    border: `1px solid ${COLORS.positiveBorder}`,
                    backgroundColor: COLORS.positiveSoft,
                    padding: '16px 22px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <MessageSquare
                      size={18}
                      color={COLORS.positive}
                      strokeWidth={1.75}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 600, color: COLORS.textPrimary }}>
                        오 바로 나왔네!
                      </div>
                      <div
                        style={{
                          marginTop: 5,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 16,
                          fontSize: 13,
                          color: COLORS.textSecondary,
                        }}
                      >
                        <span style={{ fontFamily: FONTS.mono }}>0.84s</span>
                        <span style={{ fontFamily: FONTS.mono, color: COLORS.positive }}>
                          유사도 100%
                        </span>
                        <span>
                          정답:{' '}
                          <strong style={{ fontFamily: FONTS.mono, color: COLORS.textPrimary }}>
                            serendipity
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 14px',
                      borderRadius: 9,
                      backgroundColor: COLORS.textPrimary,
                      color: '#111112',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    다음
                    <ArrowRight size={14} strokeWidth={2} />
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom shortcut bar with physical Space press */}
            <div
              style={{
                marginTop: 18,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 28,
                fontSize: 13,
                color: COLORS.textMuted,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Keycap pressed={isSpacePressed} highlight={isSpacePressed || isListening}>
                  Space
                </Keycap>
                <span style={{ color: isSpacePressed ? COLORS.textPrimary : COLORS.textMuted }}>
                  말하기 / 다음
                </span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Keycap>R</Keycap>
                발음 재생
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Keycap>H</Keycap>
                모르겠어
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Procedural Goose Coach on the right */}
      <div
        style={{
          position: 'absolute',
          right: 76,
          bottom: 72,
          zIndex: 10,
          transform: `translateY(${interpolate(enter, [0, 1], [40, 0])}px)`,
        }}
      >
        <GooseRigCard
          frame={frame}
          fps={fps}
          keyframes={gooseKeyframes}
          bubbleText={gooseBubble}
          bubbleTone={isResult ? 'positive' : 'accent'}
          width={236}
          height={250}
        />
      </div>
    </div>
  )
}
