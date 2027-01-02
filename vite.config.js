import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // NUR TESTVERSION, vor dem Pull Request wieder entfernen: Testseite mit erfundenen Leuten (/demo.html)
  build: { rollupOptions: { input: process.env.VERCEL_ENV === 'production' ? ['index.html'] : ['index.html', 'demo.html'] } },
  define: {
    // Vercel setzt VERCEL_ENV beim Build: production, preview oder development.
    // Steuert, ob die Live-App noch die bisherige Version zeigt (backend/config.js).
    __DEPLOY_ENV__: JSON.stringify(process.env.VERCEL_ENV || 'local'),
  },
})
