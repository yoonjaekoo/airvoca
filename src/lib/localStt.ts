export interface LocalSttProgress {
  status: string
  file?: string
  progress?: number
}

type PendingRequest = {
  resolve: (value: string) => void
  reject: (reason: Error) => void
  onProgress?: (p: LocalSttProgress) => void
}

let worker: Worker | null = null
let nextId = 1
let localSttReady = false
const pending = new Map<number, PendingRequest>()

export function isLocalSttReady(): boolean {
  return localSttReady
}

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./whisperWorker.ts', import.meta.url), {
      type: 'module',
    })
    worker.onmessage = (event: MessageEvent) => {
      const { type, id, text, progress, error } = event.data as {
        type: 'progress' | 'loaded' | 'result' | 'error'
        id: number
        text?: string
        progress?: LocalSttProgress
        error?: string
      }
      const req = pending.get(id)
      if (!req) return

      if (type === 'progress' && progress) {
        req.onProgress?.(progress)
        return
      }
      pending.delete(id)
      if (type === 'loaded') {
        localSttReady = true
        req.resolve('')
      } else if (type === 'result') {
        req.resolve(text ?? '')
      } else if (type === 'error') {
        req.reject(new Error(error ?? 'Local STT failed'))
      }
    }
    worker.onerror = (err) => {
      for (const req of pending.values()) {
        req.reject(new Error(err.message || 'Whisper worker error'))
      }
      pending.clear()
    }
  }
  return worker
}

/** Preload and cache the quantized Whisper model (~40MB) in the browser */
export function preloadLocalStt(onProgress?: (p: LocalSttProgress) => void): Promise<void> {
  const id = nextId++
  return new Promise<void>((resolve, reject) => {
    pending.set(id, {
      resolve: () => resolve(),
      reject,
      onProgress,
    })
    getWorker().postMessage({ type: 'load', id })
  })
}

/** Transcribe a 16kHz mono Float32Array PCM buffer locally with Whisper */
export function transcribeWithLocalStt(
  audio: Float32Array,
  language: 'en' | 'ko',
  onProgress?: (p: LocalSttProgress) => void,
): Promise<string> {
  const id = nextId++
  return new Promise<string>((resolve, reject) => {
    pending.set(id, { resolve, reject, onProgress })
    getWorker().postMessage({ type: 'transcribe', id, audio, language }, [audio.buffer])
  })
}

/** Record microphone audio and resample it to 16kHz mono Float32Array for Whisper */
export async function recordAudioForWhisper(maxDurationMs = 5000): Promise<{
  stop: () => Promise<Float32Array>
  cancel: () => void
}> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const audioCtx = new AudioContext({ sampleRate: 16000 })
  const source = audioCtx.createMediaStreamSource(stream)
  const processor = audioCtx.createScriptProcessor(4096, 1, 1)
  const chunks: Float32Array[] = []
  let finished = false

  processor.onaudioprocess = (event) => {
    if (finished) return
    const input = event.inputBuffer.getChannelData(0)
    chunks.push(new Float32Array(input))
  }

  source.connect(processor)
  processor.connect(audioCtx.destination)

  const cleanup = () => {
    if (finished) return
    finished = true
    processor.disconnect()
    source.disconnect()
    stream.getTracks().forEach((t) => t.stop())
    void audioCtx.close()
  }

  const timer = window.setTimeout(() => {
    cleanup()
  }, maxDurationMs)

  return {
    stop: async () => {
      window.clearTimeout(timer)
      cleanup()
      const totalLen = chunks.reduce((sum, c) => sum + c.length, 0)
      const merged = new Float32Array(totalLen)
      let offset = 0
      for (const c of chunks) {
        merged.set(c, offset)
        offset += c.length
      }
      return merged
    },
    cancel: () => {
      window.clearTimeout(timer)
      cleanup()
    },
  }
}
