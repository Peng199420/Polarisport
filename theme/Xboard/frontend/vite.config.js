import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'

export default defineConfig({
    plugins: [vue()],
    base:
        process.env.NODE_ENV === 'production'
            ? '/theme/Xboard/assets/stitch/'
            : '/',
    server: {
        host: '127.0.0.1',
        port: 17003,
        proxy: { '/api': 'http://127.0.0.1:17001' },
    },
    build: {
        outDir: '../assets/stitch',
        emptyOutDir: true,
        rollupOptions: {
            input: fileURLToPath(new URL('./src/main.js', import.meta.url)),
            output: {
                entryFileNames: 'portal.js',
                assetFileNames: (asset) =>
                    asset.names.some((name) => name.endsWith('.css'))
                        ? 'portal.css'
                        : '[name]-[hash][extname]',
            },
        },
    },
})
