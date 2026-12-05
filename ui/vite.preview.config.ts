import { fileURLToPath, URL } from 'node:url'
import type { ServerResponse } from 'node:http'

import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import Icons from 'unplugin-icons/vite'
import { defineConfig } from 'vite'

/**
 * 本地预览配置：脱离 Halo 控制台，用假数据渲染插件的真实页面，
 * 方便在没有 Halo 实例时核对视觉效果。仅用于开发，不参与插件打包。
 */
/** 预览用的图片占位：接口返回的图片地址在这里生成一张渐变图。 */
function placeholderImages() {
  return {
    name: 'preview-placeholder-images',
    configureServer(server: { middlewares: { use: (fn: unknown) => void } }) {
      server.middlewares.use(
        (req: { url?: string }, res: ServerResponse, next: () => void) => {
          const url = req.url ?? ''
          if (!url.includes('/files/')) return next()
          const id = url.split('/files/')[1] ?? 'preview'
          const palettes = [
            ['#dbeafe', '#bfdbfe'],
            ['#dcfce7', '#bbf7d0'],
            ['#fef3c7', '#fde68a'],
            ['#fae8ff', '#f5d0fe'],
            ['#ffe4e6', '#fecdd3'],
            ['#e0e7ff', '#c7d2fe'],
          ]
          const seed = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0)
          const palette = palettes[seed % palettes.length] ?? palettes[0]
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${palette![0]}"/><stop offset="1" stop-color="${palette![1]}"/></linearGradient></defs><rect width="480" height="360" fill="url(#g)"/><circle cx="330" cy="96" r="46" fill="#ffffff" opacity="0.5"/><path d="M0 300 Q120 220 240 300 T480 270 V360 H0Z" fill="#ffffff" opacity="0.45"/></svg>`
          res.setHeader('Content-Type', 'image/svg+xml')
          res.end(svg)
        },
      )
    },
  }
}

export default defineConfig({
  plugins: [placeholderImages(), vue(), tailwindcss(), Icons({ compiler: 'vue3' })],
  resolve: {
    alias: {
      '@halo-dev/api-client': fileURLToPath(
        new URL('./preview/stubs/api-client.ts', import.meta.url),
      ),
      '@halo-dev/ui-shared': fileURLToPath(new URL('./preview/stubs/ui-shared.ts', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5273,
    strictPort: true,
  },
})
