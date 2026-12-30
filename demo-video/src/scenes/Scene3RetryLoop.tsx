import React from 'react'
import { Check, MessageSquare, RotateCcw, X } from '../components/Icons'
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { GooseRigCard, type GooseKeyframe } from '../components/GooseRig'
import {
  LiveWaveformBars,
  SceneSectionHeader,
  StudioBackdrop,
} from '../components/StudioPrimitives'
import { COLORS, FONTS } from '../theme'

export const Scene3RetryLoop: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const enter = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 125, mass: 0.85 },
  })
  const exit = interpolate(frame, [348, 378], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })
  const opacity = Math.min(interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' }), 1 - exit)

  // Timeline (380 frames = 6.33s):
  // 0..55: Prompt "회복력 있는, 강인한" + user says "reliable"
  // 55..195: WRONG! Crimson X + shake + Annoyed Goose glare + first-letter hint "r _ _ _ _ _ _ _ t" + Queue card animates to back
  // 195..265: Retry listening! Amber waveform + user says "resilient"
  // 265..380: EXACT MATCH! Emerald check + Happy Goose + mastered check on queue!
  const phase: 'wrong' | 'retry_listen' | 'pass' =
    frame < 195 ? 'wrong' : frame < 265 ? 'retry_listen' : 'pass'

  const wrongHit = frame >= 48
  const wrongSpring = spring({
    frame: Math.max(0, frame - 48),
    fps,
    config: { damping: 14, stiffness: 180 },
  })

  // Horizontal micro-shake on wrong hit
  const shakeX =
    frame >= 48 && frame <= 78
      ? Math.sin((frame - 48) * 1.15) * interpolate(frame, [48, 78], [10, 0])
      : 0

  const retrySpring = spring({
    frame: Math.max(0, frame - 195),
    fps,
    config: { damping: 16, stiffness: 165 },
  })

  const passSpring = spring({
    frame: Math.max(0, frame - 265),
    fps,
    config: { damping: 14, stiffness: 175 },
  })

  // Queue requeue animation (frames 92 -> 148)
  const requeueMove = interpolate(frame, [92, 148], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  })

  const retryWord = 'resilient'
  const retryChars =
    frame < 212
      ? 0
      : Math.min(retryWord.length, Math.floor(interpolate(frame, [212, 255], [0, retryWord.length + 0.9])))

  const gooseKeyframes: GooseKeyframe[] = [
    { frame: 0, pose: 'curious', lookX: -0.35, lookY: -0.1 },
    { frame: 48, pose: 'annoyed', speaking: true, lookX: 0, lookY: 0 },
    { frame: 195, pose: 'curious', speaking: false, lookX: -0.4, lookY: -0.1 },
    { frame: 265, pose: 'happy', speaking: true, lookX: -0.15, lookY: 0 },
  ]

  const gooseBubble =
    phase === 'pass'
      ? '맞았어! 끝까지 기억하네!'
      : phase === 'retry_listen'
        ? '좋아, 다시 말해봐!'
        : wrongHit
          ? '아니아니 그게 아니지.\n첫 글자는 r _ _ _ _ _ _ _ t 야!'
          : '음... 뭐라고 했어?'

  const queueItems = [
    { word: 'eloquent', meaning: '유창한, 설득력 있는', status: 'queued' },
    { word: 'pragmatic', meaning: '실용적인, 현실적인', status: 'queued' },
    { word: 'meticulous', meaning: '꼼꼼한, 세심한', status: 'queued' },
  ]

  return (
    <div style={{ position: 'absolute', inset: 0, opacity }}>
      <StudioBackdrop
        accentX={38}
        accentY={52}
        accentIntensity={0.14}
        tintColor={
          phase === 'pass'
            ? '76, 195, 138'
            : phase === 'retry_listen'
              ? '224, 138, 60'
              : wrongHit
                ? '229, 72, 77'
                : '224, 138, 60'
        }
      />

      {/* Chapter heading */}
      <div style={{ position: 'absolute', top: 56, left: 88, zIndex: 5 }}>
        <SceneSectionHeader
          index="02"
          kicker="SMART RETRY LOOP"
          title="틀린 단어는 힌트와 함께 끝까지 재도전"
          localFrame={frame}
        />
      </div>

      {/* Main Split Layout: Left Oral Card + Right Smart Queue + Bottom-Right Goose */}
      <div
        style={{
          position: 'absolute',
          top: 210,
          left: 88,
          right: 88,
          display: 'grid',
          gridTemplateColumns: '1.15fr 0.85fr',
          gap: 36,
          alignItems: 'start',
          transform: `translateY(${interpolate(enter, [0, 1], [30, 0])}px) scale(${1 - exit * 0.03})`,
        }}
      >
        {/* Left Column: Focused Stage Card + Rule Strip */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            borderRadius: 24,
            border: `1px solid ${
              phase === 'pass'
                ? COLORS.positiveBorder
                : wrongHit && phase === 'wrong'
                  ? COLORS.negativeBorder
                  : COLORS.borderStrong
            }`,
            backgroundColor: COLORS.bgCard,
            padding: '34px 40px 36px',
            boxShadow: '0 32px 84px rgba(0,0,0,0.6)',
            transform: `translateX(${shakeX}px)`,
          }}
        >
          {/* Top badges */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  padding: '4px 10px',
                  borderRadius: 7,
                  border: `1px solid ${COLORS.accentBorder}`,
                  backgroundColor: COLORS.accentSoft,
                  color: COLORS.accent,
                }}
              >
                재도전 1회
              </span>
              <span style={{ fontSize: 13, color: COLORS.textMuted }}>한→영 구두 채점</span>
            </div>
            <span style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.textMuted }}>
              TRY {phase === 'wrong' ? '1 / 2' : '2 / 2'}
            </span>
          </div>

          {/* Korean meaning prompt */}
          <div
            style={{
              marginTop: 32,
              textAlign: 'center',
              fontFamily: FONTS.sans,
              fontSize: 44,
              fontWeight: 600,
              letterSpacing: '-0.025em',
              color: COLORS.textPrimary,
            }}
          >
            회복력 있는, 강인한
          </div>

          {/* Center morph indicator */}
          <div style={{ marginTop: 30, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div
              style={{
                width:
                  phase === 'retry_listen'
                    ? interpolate(retrySpring, [0, 1], [108, 224])
                    : phase === 'pass'
                      ? interpolate(passSpring, [0, 1], [224, 108])
                      : 108,
                height: 108,
                borderRadius: 999,
                border: `1.5px solid ${
                  phase === 'pass'
                    ? COLORS.positiveBorder
                    : phase === 'retry_listen'
                      ? COLORS.accent
                      : wrongHit
                        ? COLORS.negativeBorder
                        : COLORS.borderStrong
                }`,
                backgroundColor:
                  phase === 'pass'
                    ? COLORS.positiveSoft
                    : phase === 'retry_listen'
                      ? COLORS.accentSoft
                      : wrongHit
                        ? COLORS.negativeSoft
                        : COLORS.bgRaised,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow:
                  phase === 'pass'
                    ? '0 0 38px rgba(76,195,138,0.22)'
                    : phase === 'retry_listen'
                      ? '0 0 38px rgba(224,138,60,0.24)'
                      : wrongHit
                        ? '0 0 38px rgba(229,72,77,0.2)'
                        : 'none',
              }}
            >
              {phase === 'wrong' && (
                <X
                  size={38}
                  color={COLORS.negative}
                  strokeWidth={2}
                  style={{
                    transform: `scale(${interpolate(wrongSpring, [0, 1], [0.6, 1])})`,
                  }}
                />
              )}
              {phase === 'retry_listen' && (
                <LiveWaveformBars frame={frame} bars={16} width={154} height={42} color={COLORS.accent} />
              )}
              {phase === 'pass' && (
                <Check
                  size={40}
                  color={COLORS.positive}
                  strokeWidth={2.2}
                  style={{
                    transform: `scale(${interpolate(passSpring, [0, 0.5, 1], [0.55, 1.14, 1])})`,
                  }}
                />
              )}
            </div>

            {/* Recognized spoken word */}
            <div style={{ marginTop: 18, minHeight: 34, textAlign: 'center' }}>
              {phase === 'wrong' && (
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 21,
                    color: COLORS.negative,
                    textDecoration: 'line-through',
                    textDecorationColor: 'rgba(229,72,77,0.6)',
                  }}
                >
                  “reliable”
                </span>
              )}
              {phase === 'retry_listen' && (
                <span style={{ fontFamily: FONTS.mono, fontSize: 22, color: COLORS.textPrimary }}>
                  {retryChars > 0 ? `“${retryWord.slice(0, retryChars)}”` : '다시 듣는 중...'}
                </span>
              )}
              {phase === 'pass' && (
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 22,
                    fontWeight: 600,
                    color: COLORS.positive,
                  }}
                >
                  “resilient”
                </span>
              )}
            </div>
          </div>

          {/* Dynamic Banter & Hint Card */}
          <div style={{ marginTop: 22 }}>
            {phase === 'pass' ? (
              <div
                style={{
                  borderRadius: 15,
                  border: `1px solid ${COLORS.positiveBorder}`,
                  backgroundColor: COLORS.positiveSoft,
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  opacity: passSpring,
                  transform: `translateY(${interpolate(passSpring, [0, 1], [12, 0])}px)`,
                }}
              >
                <MessageSquare size={18} color={COLORS.positive} strokeWidth={1.8} />
                <div>
                  <div style={{ fontSize: 16, fontWeight: 600, color: COLORS.textPrimary }}>
                    좋았어, 이번엔 완벽하게 맞혔어!
                  </div>
                  <div
                    style={{
                      marginTop: 4,
                      fontFamily: FONTS.mono,
                      fontSize: 13,
                      color: COLORS.positive,
                    }}
                  >
                    1.12s · 유사도 100% · 정답: resilient
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  borderRadius: 15,
                  border: `1px solid ${COLORS.negativeBorder}`,
                  backgroundColor: COLORS.negativeSoft,
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  opacity: wrongHit ? wrongSpring : 0,
                }}
              >
                <MessageSquare
                  size={18}
                  color={COLORS.negative}
                  strokeWidth={1.8}
                  style={{ marginTop: 3 }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 16, fontWeight: 600, color: COLORS.textPrimary }}>
                    아니아니 그게 아니지. 다시 한 번 말해봐!
                  </div>
                  <div
                    style={{
                      marginTop: 8,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '5px 12px',
                      borderRadius: 8,
                      backgroundColor: 'rgba(15,15,16,0.65)',
                      border: `1px solid ${COLORS.borderStrong}`,
                      fontSize: 14,
                    }}
                  >
                    <span style={{ color: COLORS.textSecondary }}>첫 글자 힌트</span>
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontWeight: 600,
                        letterSpacing: '0.16em',
                        color: COLORS.accentBright,
                      }}
                    >
                      r _ _ _ _ _ _ _ t
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

          {/* Architectural 2-step retry rule strip beneath main card for visual balance */}
          <div
            style={{
              marginTop: 22,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 16,
            }}
          >
            <div
              style={{
                borderRadius: 16,
                border: `1px solid ${phase === 'wrong' && wrongHit ? COLORS.accentBorder : COLORS.borderHairline}`,
                backgroundColor: COLORS.bgCard,
                padding: '16px 20px',
              }}
            >
              <div style={{ fontFamily: FONTS.mono, fontSize: 11, color: COLORS.accent }}>
                1ST MISS · HINT
              </div>
              <div style={{ marginTop: 6, fontSize: 16, fontWeight: 600, color: COLORS.textPrimary }}>
                초성·첫 글자 힌트 즉시 제공
              </div>
              <div style={{ marginTop: 4, fontSize: 13, color: COLORS.textMuted }}>
                기억을 떠올릴 수 있게 바로 한 번 더 기회
              </div>
            </div>
            <div
              style={{
                borderRadius: 16,
                border: `1px solid ${requeueMove > 0.1 ? COLORS.accentBorder : COLORS.borderHairline}`,
                backgroundColor: COLORS.bgCard,
                padding: '16px 20px',
              }}
            >
              <div style={{ fontFamily: FONTS.mono, fontSize: 11, color: COLORS.accent }}>
                2ND MISS · REQUEUE
              </div>
              <div style={{ marginTop: 6, fontSize: 16, fontWeight: 600, color: COLORS.textPrimary }}>
                세션 뒤쪽 자동 재출제
              </div>
              <div style={{ marginTop: 4, fontSize: 13, color: COLORS.textMuted }}>
                모든 단어를 완벽히 맞힐 때까지 끝까지 반복
              </div>
            </div>
          </div>
        </div>

        {/* Right Top: Visual Session Queue Pipeline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div
            style={{
              borderRadius: 20,
              border: `1px solid ${COLORS.borderHairline}`,
              backgroundColor: COLORS.bgCard,
              padding: '22px 24px',
              boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <RotateCcw size={15} color={COLORS.accent} strokeWidth={1.8} />
                <span style={{ fontSize: 14, fontWeight: 600, color: COLORS.textPrimary }}>
                  자동 재도전 세션 큐
                </span>
              </div>
              <span style={{ fontFamily: FONTS.mono, fontSize: 12, color: COLORS.textMuted }}>
                QUEUE
              </span>
            </div>

            <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {/* Moving resilient card */}
              <div
                style={{
                  position: 'relative',
                  zIndex: 3,
                  borderRadius: 12,
                  padding: '12px 16px',
                  border: `1px solid ${
                    phase === 'pass'
                      ? COLORS.positiveBorder
                      : COLORS.accentBorder
                  }`,
                  backgroundColor:
                    phase === 'pass' ? COLORS.positiveSoft : COLORS.accentSoft,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  transform: `translateY(${requeueMove * 188}px) translateX(${Math.sin(requeueMove * Math.PI) * 26}px)`,
                }}
              >
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, color: COLORS.textPrimary }}>
                    회복력 있는, 강인한
                  </div>
                  <div style={{ fontFamily: FONTS.mono, fontSize: 12, color: COLORS.textSecondary }}>
                    {phase === 'pass' ? 'resilient · 통과 완료' : '오답 → 큐 뒤쪽으로 자동 배치'}
                  </div>
                </div>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 11,
                    padding: '3px 8px',
                    borderRadius: 6,
                    backgroundColor: 'rgba(15,15,16,0.55)',
                    color: phase === 'pass' ? COLORS.positive : COLORS.accentBright,
                  }}
                >
                  {phase === 'pass' ? 'DONE' : 'RETRY'}
                </span>
              </div>

              {/* Other queued cards shift up subtly as resilient slides behind them */}
              {queueItems.map((item, idx) => (
                <div
                  key={item.word}
                  style={{
                    borderRadius: 12,
                    padding: '11px 16px',
                    border: `1px solid ${COLORS.borderHairline}`,
                    backgroundColor: COLORS.bgDeep,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    transform: `translateY(${-requeueMove * 64}px)`,
                    opacity: 0.78 - idx * 0.1,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500, color: COLORS.textSecondary }}>
                      {item.meaning}
                    </div>
                    <div style={{ fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted }}>
                      {item.word}
                    </div>
                  </div>
                  <span style={{ fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted }}>
                    #{idx + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Goose Coach positioned right below queue */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            <GooseRigCard
              frame={frame}
              fps={fps}
              keyframes={gooseKeyframes}
              bubbleText={gooseBubble}
              bubbleTone={phase === 'pass' ? 'positive' : wrongHit && phase === 'wrong' ? 'negative' : 'accent'}
              width={216}
              height={226}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
