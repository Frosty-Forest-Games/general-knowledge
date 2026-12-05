import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/literata/opsz.css'
import './styles/global.css'
import { App } from './app/App'

// Makes the app work offline and quietly updates it when a new version is published.
registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
