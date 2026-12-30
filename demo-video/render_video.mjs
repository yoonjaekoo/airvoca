import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundle } from '@remotion/bundler'
import { renderMedia, selectComposition } from '@remotion/renderer'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outputPath =
  process.argv[2] ||
  path.resolve(__dirname, '..', 'AirVoca_Demo.mp4')

async function main() {
  const t0 = Date.now()
  console.log('Bundling AirVocaDemo...')
  const serveUrl = await bundle({
    entryPoint: path.join(__dirname, 'src', 'index.ts'),
    publicDir: path.join(__dirname, 'public'),
  })

  const composition = await selectComposition({
    serveUrl,
    id: 'AirVocaDemo',
  })

  const concurrency = Math.max(2, Math.min(8, Math.floor(os.cpus().length * 0.75)))
  console.log(
    `Rendering ${composition.durationInFrames} frames (${composition.width}x${composition.height} @ ${composition.fps}fps) with concurrency=${concurrency}...`,
  )

  let lastLoggedPct = -1
  await renderMedia({
    composition,
    serveUrl,
    codec: 'h264',
    pixelFormat: 'yuv420p',
    crf: 16,
    imageFormat: 'jpeg',
    jpegQuality: 92,
    concurrency,
    outputLocation: outputPath,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 100)
      if (pct >= lastLoggedPct + 10 || pct === 100) {
        lastLoggedPct = pct
        console.log(`Render progress: ${pct}%`)
      }
    },
  })

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1)
  console.log(`Done! Saved to ${outputPath} in ${elapsed}s`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
