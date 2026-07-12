import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// The production build is a single self-contained HTML file that runs from
// file:// with no server or install — committed at the repo root.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
})
