'use dom'

import React, { useEffect } from 'react'
import App from '../../src/App.jsx'
import { configureAtlasPlatform } from '../../src/lib/api.js'
import '../../src/styles.css'

export default function AtlasScreens({ onThemeChange, requestAtlas, readSession, writeSession, shareInvite, copyInvite, invite, dismissInvite }) {
  useEffect(() => {
    if (!__DEV__) return
    let active = true
    let revision
    let timer

    async function checkRevision() {
      try {
        const response = await fetch('/_atlas/revision', { cache: 'no-store' })
        if (response.ok && active) {
          const next = await response.text()
          if (!active) return
          if (revision !== undefined && next !== revision) {
            window.location.reload()
            return
          }
          revision = next
        }
      } catch {
        // Metro can briefly be unavailable during development.
      }
      if (active) timer = window.setTimeout(checkRevision, 1000)
    }

    checkRevision()
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [])

  if (!requestAtlas || !readSession || !writeSession) return null

  configureAtlasPlatform({
    request: async (path, options, mode) => {
      const result = await requestAtlas(path, options, mode)
      const headers = { 'Content-Type': result.contentType || 'application/json' }
      const body = mode === 'blob' && result.ok
        ? Uint8Array.from(atob(result.body), character => character.charCodeAt(0))
        : result.body
      return new Response(result.status === 204 || result.status === 205 ? null : body, {
        headers,
        status: result.status,
      })
    },
    readSession,
    writeSession,
  })

  return <App onThemeChange={onThemeChange} nativeInvite={invite} onDismissInvite={dismissInvite} onShareInvite={shareInvite} onCopyInvite={copyInvite} />
}
