import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import { APP_MODE, backendConfig } from './backend/config'
import './app/appInstall' // früh laden, sonst geht die Installations-Meldung von Android verloren
import './index.css'

// Überall die neue Version; die alte nur noch mit VITE_APP_MODE=legacy (siehe backend/config.js)
const App = lazy(async () => {
  if (APP_MODE !== 'league') return import('./App.jsx')
  // Nur Testversion: 1. oder 20. Januar mit erfundenen Leuten durchspielen, siehe simulation/start.js
  if (backendConfig.isDevProject && window.location.search.includes('simulation=')) {
    const { startSimulation } = await import('./simulation/start.js')
    startSimulation()
  }
  return import('./app/LeagueApp.jsx')
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Suspense fallback={null}>
      <App />
    </Suspense>
  </React.StrictMode>,
)
