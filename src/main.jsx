import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import { APP_MODE } from './backend/config'
import './app/appInstall' // früh laden, sonst geht die Installations-Meldung von Android verloren
import './index.css'

// Überall die neue Version; die alte nur noch mit VITE_APP_MODE=legacy (siehe backend/config.js)
const App = lazy(() => (APP_MODE === 'league' ? import('./app/LeagueApp.jsx') : import('./App.jsx')))

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Suspense fallback={null}>
      <App />
    </Suspense>
  </React.StrictMode>,
)
