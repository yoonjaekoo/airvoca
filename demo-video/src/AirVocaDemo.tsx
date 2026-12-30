import React, { useEffect, useState } from 'react'
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, staticFile } from 'remotion'
import { Scene1Intro } from './scenes/Scene1Intro'
import { Scene2OralTest } from './scenes/Scene2OralTest'
import { Scene3RetryLoop } from './scenes/Scene3RetryLoop'
import { Scene4RadioMode } from './scenes/Scene4RadioMode'
import { Scene5GeminiExtract } from './scenes/Scene5GeminiExtract'
import { Scene6Outro } from './scenes/Scene6Outro'
import { COLORS, SCENE } from './theme'

export const AirVocaDemo: React.FC = () => {
  const [fontHandle] = useState(() => delayRender('Loading studio fonts'))

  useEffect(() => {
    let settled = false
    const done = () => {
      if (!settled) {
        settled = true
        continueRender(fontHandle)
      }
    }
    const timer = setTimeout(done, 3000)
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(done).catch(done)
    } else {
      done()
    }
    return () => clearTimeout(timer)
  }, [fontHandle])

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgObsidian, overflow: 'hidden' }}>
      <Audio src={staticFile('soundtrack.wav')} volume={0.95} />

      <Sequence from={SCENE.intro.start} durationInFrames={SCENE.intro.duration}>
        <Scene1Intro />
      </Sequence>

      <Sequence from={SCENE.oralTest.start} durationInFrames={SCENE.oralTest.duration}>
        <Scene2OralTest />
      </Sequence>

      <Sequence from={SCENE.retryLoop.start} durationInFrames={SCENE.retryLoop.duration}>
        <Scene3RetryLoop />
      </Sequence>

      <Sequence from={SCENE.radioMode.start} durationInFrames={SCENE.radioMode.duration}>
        <Scene4RadioMode />
      </Sequence>

      <Sequence from={SCENE.geminiExtract.start} durationInFrames={SCENE.geminiExtract.duration}>
        <Scene5GeminiExtract />
      </Sequence>

      <Sequence from={SCENE.outro.start} durationInFrames={SCENE.outro.duration}>
        <Scene6Outro />
      </Sequence>
    </AbsoluteFill>
  )
}
