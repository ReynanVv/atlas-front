import { useEffect, useState } from 'react'
import { Linking, Share, StyleSheet } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import * as Clipboard from 'expo-clipboard'
import * as SecureStore from 'expo-secure-store'
import AtlasScreens from './AtlasScreens.jsx'
import { inviteCode } from './atlas.js'
import { requestAtlas } from './native-transport.js'

const sessionKey = 'atlas.auth.token'
let sessionWrite = Promise.resolve()

async function readSession() {
  await sessionWrite
  return SecureStore.getItemAsync(sessionKey)
}

function writeSession(token) {
  const write = sessionWrite.then(() => token
    ? SecureStore.setItemAsync(sessionKey, token)
    : SecureStore.deleteItemAsync(sessionKey))
  sessionWrite = write.catch(() => {})
  return write
}

function shareInvite(url) {
  return Share.share({ title: 'Convite Atlas', message: url })
}

export default function App() {
  const [darkMode, setDarkMode] = useState(false)
  const [invite, setInvite] = useState('')

  useEffect(() => {
    function openInvite(url) {
      const code = inviteCode(url)
      if (code) setInvite(code)
    }

    let active = true
    const subscription = Linking.addEventListener('url', ({ url }) => openInvite(url))
    Linking.getInitialURL().then(url => {
      if (active && url) openInvite(url)
    }).catch(() => {})
    return () => {
      active = false
      subscription.remove()
    }
  }, [])

  const surfaceStyle = [styles.screen, darkMode && styles.dark]

  return (
    <SafeAreaProvider>
      <SafeAreaView style={surfaceStyle}>
        <StatusBar style={darkMode ? 'light' : 'dark'} />
        <AtlasScreens
          onThemeChange={async value => setDarkMode(value)}
          requestAtlas={requestAtlas}
          readSession={readSession}
          writeSession={writeSession}
          shareInvite={shareInvite}
          copyInvite={Clipboard.setStringAsync}
          invite={invite}
          dismissInvite={() => setInvite('')}
          dom={{
            style: surfaceStyle,
            containerStyle: surfaceStyle,
            matchContents: false,
            overScrollMode: 'never',
            bounces: false,
            allowsInlineMediaPlayback: true,
            mediaPlaybackRequiresUserAction: false,
            allowsFullscreenVideo: true,
            javaScriptEnabled: true,
            domStorageEnabled: true,
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  dark: { backgroundColor: '#101822' },
  screen: { flex: 1, backgroundColor: '#f7f8fa' },
})
