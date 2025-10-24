import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Set BASE_PATH in the GitHub Actions workflow to '/<your-repo-name>/'.
// Locally this will default to '/'
export default defineConfig({
  plugins: [react()],
  base: process.env.BASE_PATH ?? '/',
})
