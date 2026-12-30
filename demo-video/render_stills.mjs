import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundle } from '@remotion/bundler'
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outDir =
  process.argv[2] ||
  path.join(__dirname, 'stills')

const frames = [140, 375, 505, 755, 1185, 1465, 1675]

async function main() {
  console.log('Bundling composition...')
  const serveUrl = await bundle({
    entryPoint: path.join(__dirname, 'src', 'index.ts'),
    publicDir: path.join(__dirname, 'public'),
  })

  console.log('Opening headless browser...')
  const browser = await openBrowser('chrome')
  try {
    const composition = await selectComposition({
      serveUrl,
      id: 'AirVocaDemo',
      puppeteerInstance: browser,
    })

    for (const f of frames) {
      const output = path.join(outDir, `frame_${f}.png`)
      await renderStill({
        composition,
        serveUrl,
        output,
        frame: f,
        imageFormat: 'png',
        puppeteerInstance: browser,
      })
      console.log(`Rendered frame ${f} -> ${output}`)
    }
  } finally {
    await browser.close({ silent: true })
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
