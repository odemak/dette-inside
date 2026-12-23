import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig, type Plugin } from 'vite'

const workerFile = 'service-worker.js'

/** Gives the service worker the files to keep offline: the whole build. */
function offlineFiles(): Plugin {
  return {
    name: 'offline-files',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const worker = bundle[workerFile]
      if (worker?.type !== 'chunk') throw new Error(`${workerFile} is missing from the build`)

      const contents = new Map<string, string | Uint8Array>()
      for (const output of Object.values(bundle)) {
        if (output === worker) continue
        // The page goes by `/`: hosts redirect `/index.html`, and a browser
        // refuses a redirected copy as a page.
        const path = output.fileName === 'index.html' ? '/' : `/${output.fileName}`
        contents.set(path, output.type === 'chunk' ? output.code : output.source)
      }
      for (const entry of readdirSync('public', { recursive: true, withFileTypes: true })) {
        // `_headers` is Cloudflare's configuration, never served.
        if (!entry.isFile() || entry.name.startsWith('.') || entry.name === '_headers') continue
        const file = `${entry.parentPath}/${entry.name}`
        contents.set(file.slice('public'.length), readFileSync(file))
      }
      if (!contents.has('/')) throw new Error('index.html is missing from the build')

      const hash = createHash('sha256').update(worker.code)
      for (const [path, content] of contents) hash.update(path).update(content)
      const version = hash.digest('hex').slice(0, 8)
      const build = JSON.stringify({ version, files: [...contents.keys()] })
      worker.code = worker.code.replace('__BUILD__', () => build)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [svelte(), offlineFiles()],
  build: {
    rolldownOptions: {
      input: { index: 'index.html', 'service-worker': 'src/platform/pwa/service-worker.ts' },
      output: {
        // The worker keeps its name, so browsers find its next version.
        entryFileNames: ({ name }) =>
          name === 'service-worker' ? workerFile : 'assets/[name]-[hash].js',
      },
    },
  },
})
