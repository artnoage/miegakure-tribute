import { build, context } from 'esbuild'
import { homedir } from 'node:os'
import { copyFile, cp, mkdir, writeFile, readFile } from 'node:fs/promises'

const serve = process.argv.includes('--serve')
await mkdir('dist', { recursive: true })
async function files() {
  await cp('static', 'dist', { recursive: true })
  const music = process.env.GARDEN_AUDIO || homedir() + '/OneDrive/projects/miegakur/audio/garden.mp3'
  await copyFile(music, 'dist/garden.mp3').catch(e=>{
    if(e.code!=='ENOENT')throw e
    console.warn('No garden audio source. Effects only.')
  })
  const fonts = ['@fontsource/cormorant-garamond', '@fontsource-variable/outfit']
  await copyFile('node_modules/'+fonts[0]+'/files/cormorant-garamond-latin-600-normal.woff2', 'dist/display.woff2')
  await copyFile('node_modules/'+fonts[1]+'/files/outfit-latin-wght-normal.woff2', 'dist/ui.woff2')
  const licenses = await Promise.all(['three', ...fonts].map(pkg=>readFile('node_modules/'+pkg+'/LICENSE', 'utf8')))
  await writeFile('dist/licenses.txt',licenses.join('\n\n'))
}
const options = {
  entryPoints: ['src/main.js'], outfile: 'dist/game.js',
  define:{__DEV__:String(serve)}, target:'es2022', bundle:true, format:'esm', minify:!serve,
  logLevel:'info', legalComments:'inline',
}
await files()
if (serve) {
  const bundler = await context({...options, plugins:[{name:'static', setup(build) {
    build.onStart(files)
  }}]})
  await bundler.serve({ servedir:'dist', host:'127.0.0.1', port:5196 })
} else await build(options)
