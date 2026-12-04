import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import { APP_MODE } from './backend/config'
import './index.css'

// Live-App bleibt bis zum Starttermin die bisherige Version (siehe backend/config.js)
const App = lazy(() => (APP_MODE === 'league' ? import('./app/LeagueApp.jsx') : import('./App.jsx')))

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Suspense fallback={null}>
      <App />
    </Suspense>
  </React.StrictMode>,
)
