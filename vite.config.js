import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { createReadStream, existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { resolve } from 'node:path'

const downloads = {
  '/downloads/Aether-Windows-Setup.exe': 'releases/windows/Aether Weather Setup.exe',
  '/downloads/Aether-Android.apk': 'releases/android/Aether Weather.apk'
}
function appDownloads() {
  return {
    name: 'app-downloads',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = downloads[req.url?.split('?')[0]]
        if (!file || !existsSync(resolve(file))) return next()
        res.setHeader('Content-Type', 'application/octet-stream')
        res.setHeader('Content-Disposition', `attachment; filename="${req.url.split('/').pop().split('?')[0]}"`)
        createReadStream(resolve(file)).pipe(res)
      })
    },
    closeBundle() {
      for (const [url, file] of Object.entries(downloads)) {
        if (!existsSync(resolve(file))) continue
        mkdirSync(resolve('dist/downloads'), { recursive: true })
        copyFileSync(resolve(file), resolve('dist', '.' + url))
      }
    }
  }
}

export default defineConfig({
  server: {
    watch: { ignored: ['**/.starter-backup/**', '**/dist/**'] }
  },
  plugins: [
    tailwindcss(),
    appDownloads(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,webp}'] },
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Aether Weather',
        short_name: 'Aether',
        description: 'Погода и прогноз для городов мира',
        lang: 'ru',
        theme_color: '#101b32',
        background_color: '#101b32',
        display: 'standalone',
        id: '/',
        scope: '/',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      }
    })
  ]
})
