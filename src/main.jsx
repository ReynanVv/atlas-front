import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { configureBrowserApi, configureGoogleClientId } from './lib/api.js'
import './styles.css'

configureBrowserApi(import.meta.env.VITE_API_URL)
configureGoogleClientId(import.meta.env.VITE_GOOGLE_CLIENT_ID)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
