import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Generates the app icons (Home Screen icon, favicon) from public/icon.svg.
// Run with: npm run icons
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background: '#2f6b6a' } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#2f6b6a' } },
  },
  images: ['public/icon.svg'],
})
