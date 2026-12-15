import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:8173'
export default defineConfig({
  testDir: 'tests',
  use: { baseURL },
  webServer: {
    command: 'python -m http.server 8173 --bind 127.0.0.1 --directory site',
    url: baseURL,
    stderr: 'ignore',
  },
})
