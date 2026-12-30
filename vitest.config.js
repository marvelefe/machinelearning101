import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  resolve: {
    alias: {
      '~': resolve(__dirname, './'),
      '@': resolve(__dirname, './'),
      '#app': resolve(__dirname, './node_modules/nuxt/dist/app'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
})