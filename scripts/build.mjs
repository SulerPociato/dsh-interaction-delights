import { build, transform } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const result = await build({
  absWorkingDir: root,
  entryPoints: ['src/client.js'],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'es2022',
  charset: 'utf8',
  minify: true,
  plugins: [
    {
      name: 'compact-inline-styles',
      setup(bundler) {
        bundler.onLoad({ filter: /\.css$/ }, async ({ path }) => {
          const { code, warnings } = await transform(await readFile(path, 'utf8'), {
            loader: 'css',
            target: 'chrome110',
            charset: 'utf8',
            minify: true,
            sourcefile: path,
          })
          return { contents: code, loader: 'text', warnings }
        })
      },
    },
  ],
  write: false,
  banner: { js: '// Generated from src/ by npm run build. Edit the sources, then rebuild.' },
})
const target = new URL('../client.js', import.meta.url)
const output = result.outputFiles[0].text
if (process.argv.includes('--check')) {
  if ((await readFile(target, 'utf8')).replaceAll('\r\n', '\n') !== output) {
    throw new Error('client.js is stale. Run npm run build.')
  }
} else {
  await writeFile(target, output)
}
