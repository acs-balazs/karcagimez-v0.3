import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { preloadCriticalAndLightAssets } from './utils/assetPreloader.js'

const waitForLoaderStart =
  typeof window.__kmWaitForLoaderStart === 'function'
    ? window.__kmWaitForLoaderStart()
    : Promise.resolve()

waitForLoaderStart.then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )

  preloadCriticalAndLightAssets().finally(() => {
    window.__kmMarkAppReady?.()
  })
})
