import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import type { Plugin } from 'vite'

// After a build, lists every file it produced and writes /sw.js: that list, then the
// service worker in src/offline/sw.js.
export function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    writeBundle({ dir }) {
      if (!dir) return
      const paths = readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && !entry.name.startsWith('.') && !entry.name.endsWith('.map') && entry.name !== 'sw.js')
        .map((entry) => join(entry.parentPath, entry.name))
        .sort()
      const worker = readFileSync(new URL('./src/offline/sw.js', import.meta.url), 'utf8')

      const hash = createHash('sha256').update(worker)
      for (const path of paths) hash.update(relative(dir, path)).update(readFileSync(path))
      const files = paths
        .map((path) => '/' + relative(dir, path).split(sep).join('/'))
        .map((path) => (path === '/index.html' ? '/' : path)) // the address the page is served at
      const precache = { version: hash.digest('hex').slice(0, 12), files }

      writeFileSync(join(dir, 'sw.js'), `self.PRECACHE = ${JSON.stringify(precache)}\n\n${worker}`)
    },
  }
}
