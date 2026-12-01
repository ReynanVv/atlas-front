'use dom'

import React from 'react'
import App from '../../src/App.jsx'
import { configureAtlasPlatform } from '../../src/lib/api.js'
import '../../src/styles.css'

export default function AtlasScreens({ requestAtlas, readSession, writeSession, shareInvite, copyInvite, invite, dismissInvite }) {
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

  return <App nativeInvite={invite} onDismissInvite={dismissInvite} onShareInvite={shareInvite} onCopyInvite={copyInvite} />
}
