import React from 'react'
import { Composition } from 'remotion'
import { AirVocaDemo } from './AirVocaDemo'
import './styles.css'
import { DURATION_FRAMES, FPS, HEIGHT, WIDTH } from './theme'

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="AirVocaDemo"
      component={AirVocaDemo}
      durationInFrames={DURATION_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  )
}
