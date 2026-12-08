import { useEffect, useRef, useState } from 'react'
import { apiRequest, getGoogleClientId, isNativePlatform } from '../lib/api.js'

const GIS_SRC = 'https://accounts.google.com/gsi/client'
let gisScriptPromise = null
let providerClientIdPromise = null

function loadGoogleScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Indisponível fora do navegador.'))
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google)
  if (!gisScriptPromise) {
    gisScriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${GIS_SRC}"]`)
      if (existing) {
        existing.addEventListener('load', () => resolve(window.google), { once: true })
        existing.addEventListener('error', () => reject(new Error('Não foi possível carregar o login do Google.')), { once: true })
        return
      }
      const script = document.createElement('script')
      script.src = GIS_SRC
      script.async = true
      script.defer = true
      script.onload = () => {
        if (window.google?.accounts?.oauth2) resolve(window.google)
        else reject(new Error('Serviço de login do Google indisponível.'))
      }
      script.onerror = () => {
        gisScriptPromise = null
        reject(new Error('Não foi possível carregar o login do Google.'))
      }
      document.head.appendChild(script)
    })
  }
  return gisScriptPromise
}

function resolveGoogleClientId() {
  if (isNativePlatform()) return Promise.resolve('')
  const envClientId = getGoogleClientId()
  if (envClientId) return Promise.resolve(envClientId)
  if (!providerClientIdPromise) {
    providerClientIdPromise = apiRequest('/auth/providers')
      .then((data) => (data?.google?.enabled ? String(data.google.clientId || '').trim() : ''))
      .catch(() => '')
  }
  return providerClientIdPromise
}

function GoogleMark() {
  return <span className="google-mark" aria-hidden="true">G</span>
}

export default function GoogleSignInButton({
  label = 'Continuar com o Google',
  disabled = false,
  onAuth,
  onError,
}) {
  const onAuthRef = useRef(onAuth)
  const [clientId, setClientId] = useState('')
  const [opening, setOpening] = useState(false)

  useEffect(() => {
    onAuthRef.current = onAuth
  }, [onAuth])

  useEffect(() => {
    let active = true
    resolveGoogleClientId().then((id) => {
      if (active) {
        setClientId(id)
        if (id) loadGoogleScript().catch(() => {})
      }
    })
    return () => { active = false }
  }, [])

  const handleClick = async () => {
    if (!clientId || disabled || opening) return
    setOpening(true)
    onError?.('')
    try {
      const google = await loadGoogleScript()
      const client = google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        callback: (response) => {
          setOpening(false)
          if (response?.access_token) {
            onAuthRef.current?.({ accessToken: response.access_token })
          } else if (response?.error && response.error !== 'access_denied') {
            onError?.('Não foi possível autenticar com o Google.')
          }
        },
        error_callback: () => {
          setOpening(false)
        },
      })
      client.requestAccessToken()
    } catch (error) {
      setOpening(false)
      onError?.(error.message)
    }
  }

  if (!clientId) return null

  return <div className="google-auth-wrap">
    <button
      type="button"
      className="google-auth-btn"
      disabled={disabled || opening}
      onClick={handleClick}
    >
      {opening
        ? <><span className="loading-spinner" aria-hidden="true" /> Conectando ao Google...</>
        : <><GoogleMark /><span>{label}</span></>}
    </button>
    <div className="auth-or-divider" aria-hidden="true"><span>ou</span></div>
  </div>
}
