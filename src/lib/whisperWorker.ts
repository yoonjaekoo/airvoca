import { pipeline, env } from '@huggingface/transformers'

// Browser-only caching via Cache API (no local filesystem access)
env.allowLocalModels = false

const MODEL_ID = 'onnx-community/whisper-tiny'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let transcriberPromise: Promise<any> | null = null

function getTranscriber(onProgress?: (progress: { status: string; file?: string; progress?: number }) => void) {
  if (!transcriberPromise) {
    transcriberPromise = pipeline('automatic-speech-recognition', MODEL_ID, {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: (data: { status: string; file?: string; progress?: number }) => {
        onProgress?.(data)
      },
    })
  }
  return transcriberPromise
}

self.onmessage = async (event: MessageEvent) => {
  const { type, id, audio, language } = event.data as {
    type: 'load' | 'transcribe'
    id: number
    audio?: Float32Array
    language?: 'en' | 'ko'
  }

  try {
    if (type === 'load') {
      await getTranscriber((progress) => {
        self.postMessage({ type: 'progress', id, progress })
      })
      self.postMessage({ type: 'loaded', id })
      return
    }

    if (type === 'transcribe' && audio) {
      const transcriber = await getTranscriber((progress) => {
        self.postMessage({ type: 'progress', id, progress })
      })
      const output = await transcriber(audio, {
        language: language ?? 'en',
        task: 'transcribe',
        chunk_length_s: 15,
        stride_length_s: 3,
      })
      const text = typeof output?.text === 'string' ? output.text.trim() : ''
      self.postMessage({ type: 'result', id, text })
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    self.postMessage({ type: 'error', id, error: message })
  }
}
