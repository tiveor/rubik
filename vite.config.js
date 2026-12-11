import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/rubik/',
  test: {
    // Agent worktrees live under .claude/; their copies of the tests are not ours.
    exclude: ['**/node_modules/**', '**/dist/**', '.claude/**'],
  },
  plugins: [react()]
})
