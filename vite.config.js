import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

function scanDir(dir, base = '') {
  if (!fs.existsSync(dir)) return []
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${entry.name}` : entry.name
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...scanDir(full, rel))
    } else {
      out.push(rel)
    }
  }
  return out
}

function publicAssetsPlugin() {
  const virtualId = 'virtual:public-assets'
  const resolvedId = '\0' + virtualId
  const assetsDir = path.resolve(process.cwd(), 'public', 'assets')

  return {
    name: 'public-assets-manifest',
    resolveId(id) {
      if (id === virtualId) return resolvedId
    },
    load(id) {
      if (id === resolvedId) {
        const files = scanDir(assetsDir)
        return `export const PUBLIC_ASSETS = ${JSON.stringify(files)};`
      }
    },
    configureServer(server) {
      server.middlewares.use('/assets-manifest.json', (_req, res) => {
        const files = scanDir(assetsDir)
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify(files, null, 2))
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), publicAssetsPlugin()],
  server: {
    hmr: true,
  },
})
