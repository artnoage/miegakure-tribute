import { build, context } from 'esbuild'
import { existsSync } from 'node:fs'
import { copyFile, cp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'

const serve = process.argv.includes('--serve')
const out = serve ? '.local/preview' : 'dist'
await mkdir(out, { recursive: true })
const music = process.env.GARDEN_AUDIO || '.local/garden.mp3'
const hasMusic = existsSync(music)
if (hasMusic) await copyFile(music, out + '/garden.mp3')
else {
  await rm(out + '/garden.mp3', { force: true })
  console.warn('No garden audio source. Effects only.')
}
async function files() {
  await cp('static', out, { recursive: true })
  const rays = Array.from(
    { length: 8 },
    (_, i) => `<path d="M32 7v6" transform="rotate(${i * 45} 32 32)"/>`,
  ).join('')
  await writeFile(
    out + '/mark.svg',
    `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
    <rect width="64" height="64" rx="18" fill="#204b4d"/>
    <circle cx="32" cy="32" r="13" fill="#ffcb64"/>
    <g stroke="#ffcb64" stroke-width="3" stroke-linecap="round">${rays}</g>
  </svg>`,
  )
  const fonts = ['@fontsource/cormorant-garamond', '@fontsource-variable/outfit']
  await copyFile(
    'node_modules/' + fonts[0] + '/files/cormorant-garamond-latin-600-normal.woff2',
    out + '/display.woff2',
  )
  await copyFile('node_modules/' + fonts[1] + '/files/outfit-latin-wght-normal.woff2', out + '/ui.woff2')
  const licenses = await Promise.all(
    ['three', ...fonts].map((pkg) => readFile('node_modules/' + pkg + '/LICENSE', 'utf8')),
  )
  await writeFile(out + '/licenses.txt', licenses.join('\n\n'))
}
const options = {
  entryPoints: ['src/main.js'],
  outfile: out + '/game.js',
  define: { __DEV__: String(serve), __SCORE__: String(hasMusic) },
  target: 'es2022',
  bundle: true,
  format: 'esm',
  minify: !serve,
  logLevel: 'info',
  legalComments: 'inline',
}
await files()
if (serve) {
  const bundler = await context({
    ...options,
    plugins: [
      {
        name: 'static',
        setup(instance) {
          instance.onStart(files)
        },
      },
    ],
  })
  await bundler.serve({ servedir: out, host: '127.0.0.1', port: 5196 })
} else await build(options)
