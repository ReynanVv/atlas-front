import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, BackHandler, Linking, ScrollView, StyleSheet, Text, ToastAndroid, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'
import * as SecureStore from 'expo-secure-store'
import { normalizeFeedback } from '../../src/lib/feedback.js'
import { atlas, inviteCode } from './atlas.js'
import Auth from './Auth.jsx'
import { InviteLookup } from './Invite.jsx'
import Session from './Session.jsx'
import Student from './Student.jsx'
import Trainer from './Trainer.jsx'
import WorkoutBuilder from './WorkoutBuilder.jsx'
import { Button, Card, Copy, ErrorText, Heading, Subtitle, colors, styles, useAction } from './ui.jsx'

const tokenKey = 'atlas.auth.token'
const roleLabel = (role) => role === 'trainer' ? 'Treinador' : 'Aluno'

function notify(kind, title) {
  const feedback = normalizeFeedback({ kind, title })
  ToastAndroid.show(feedback.title, feedback.kind === 'success' ? ToastAndroid.SHORT : ToastAndroid.LONG)
}

function AtlasApp() {
  const [session, setSession] = useState(null)
  const activeToken = useRef(null)
  const [booted, setBooted] = useState(false)
  const [page, setPage] = useState('home')
  const [incoming, setIncoming] = useState('')
  const [assignedStudent, setAssignedStudent] = useState(null)
  const [target, setTarget] = useState(null)
  const boot = useAction()
  const accepting = useAction()
  const account = useAction()
  const { token, user } = session || {}

  const restore = () => boot.run(async () => {
    const stored = await SecureStore.getItemAsync(tokenKey)
    if (stored) {
      try {
        const profile = await atlas.me(stored)
        activeToken.current = stored
        setSession({ token: stored, user: profile.user })
      } catch (error) {
        if (error.status !== 401) throw error
        await SecureStore.deleteItemAsync(tokenKey)
      }
    }
    setBooted(true)
  })

  useEffect(() => {
    restore()
    function open(url) {
      const code = inviteCode(url)
      if (code) {
        setIncoming(code)
        setPage('invite')
      }
    }
    Linking.getInitialURL().then(open).catch(() => {})
    const subscription = Linking.addEventListener('url', ({ url }) => open(url))
    return () => subscription.remove()
  }, [])

  function goHome() {
    setIncoming('')
    setPage('home')
    accepting.setError('')
  }

  useEffect(() => {
    if (!user || page === 'home') return
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!accepting.busy && !account.busy) goHome()
      return true
    })
    return () => subscription.remove()
  }, [user, page, accepting.busy, account.busy])

  async function withSession(operation) {
    try {
      return await operation(token)
    } catch (error) {
      if (error.status === 401 && activeToken.current === token) {
        activeToken.current = null
        try { await SecureStore.deleteItemAsync(tokenKey) }
        finally {
          setSession(null)
          notify('warning', 'Sua sessão expirou. Entre novamente.')
        }
      }
      throw error
    }
  }

  async function onLogin(result, code) {
    await SecureStore.setItemAsync(tokenKey, result.token)
    activeToken.current = result.token
    setSession(result)
    if (code || (code === undefined && incoming)) {
      setIncoming(code || incoming)
      setPage('invite')
    } else goHome()
  }

  function accept(preview) {
    accepting.run(async () => {
      await withSession((activeToken) => atlas.acceptInvite(activeToken, preview.code))
      setSession((current) => ({
        ...current,
        user: { ...current.user, role: 'student', profiles: [...new Set([...(current.user.profiles || [user.role]), 'student'])] },
      }))
      goHome()
    })
  }

  function switchRole(role) {
    account.run(async () => {
      const profile = await withSession((activeToken) => atlas.switchRole(activeToken, role))
      setSession({ token, user: profile.user })
      goHome()
    })
  }

  function logout() {
    account.run(async () => {
      await SecureStore.deleteItemAsync(tokenKey)
      activeToken.current = null
      setSession(null)
      goHome()
      try { await atlas.logout(token) }
      catch (error) {
        if (error.status !== 401) notify('warning', 'Sessão removida deste aparelho. O servidor não confirmou a saída.')
      }
    })
  }

  function openAccount() {
    setPage('account')
    account.run(async () => {
      const profile = await withSession(atlas.me)
      setSession({ token, user: profile.user })
    })
  }

  let content
  if (!booted) {
    content = <Card>
      <Heading>Atlas</Heading>
      {boot.busy ? <ActivityIndicator color={colors.ink} /> : <>
        <ErrorText>{boot.error}</ErrorText>
        <Button title="Tentar restaurar sessão" onPress={restore} />
      </>}
    </Card>
  } else if (!user) {
    content = <Auth incoming={incoming} onLogin={onLogin} clearInvite={() => setIncoming('')} />
  } else if (page === 'account') {
    content = <View style={styles.stack}>
      <Heading>Conta</Heading>
      <Card>
        <Subtitle>{user.name}</Subtitle>
        <Copy>{user.email}</Copy>
        <Copy>Perfil ativo: {roleLabel(user.role)}</Copy>
        <ErrorText>{account.error}</ErrorText>
        {(user.profiles || []).filter((role) => role !== user.role).map((role) =>
          <Button key={role} title={`Usar perfil de ${roleLabel(role).toLowerCase()}`}
            secondary disabled={account.busy} onPress={() => switchRole(role)} />)}
        <Button title="Aceitar convite de treinador" secondary disabled={account.busy} onPress={() => setPage('invite')} />
        <Button title="Sair da conta" secondary busy={account.busy} onPress={logout} />
      </Card>
      <Button title="Voltar" secondary disabled={account.busy} onPress={goHome} />
    </View>
  } else if (page === 'invite') {
    content = <View style={styles.stack}>
      <Heading>Vincular treinador</Heading>
      <InviteLookup key={incoming || 'manual'} incoming={incoming} confirmLabel="Aceitar convite" onConfirm={accept} action={accepting} />
      <Button title="Voltar" secondary disabled={accepting.busy} onPress={goHome} />
    </View>
  } else if (user.role === 'trainer' && page === 'workout' && assignedStudent) {
    content = <WorkoutBuilder student={assignedStudent} withSession={withSession} onBack={goHome}
      onSaved={() => { notify('success', 'Treino prescrito.'); goHome() }} />
  } else if (user.role === 'student' && page === 'session' && target) {
    content = <Session target={target} withSession={withSession} onPause={goHome}
      onFinish={() => { notify('success', 'Prescrição concluída.'); goHome() }} />
  } else if (user.role === 'trainer') {
    content = <Trainer user={user} withSession={withSession} onChoose={(student) => {
      setAssignedStudent(student)
      setPage('workout')
    }} />
  } else {
    content = <Student user={user} withSession={withSession} onInvite={() => setPage('invite')}
      onStart={(workout, prescription) => { setTarget({ workout, prescription }); setPage('session') }} />
  }

  const signedOut = booted && !user
  return <SafeAreaView style={[screen.safe, signedOut && screen.authSafe]}>
    {signedOut && <LinearGradient colors={['#071426', '#0b1b3a', '#101e2f']}
      locations={[0, 0.62, 1]} style={StyleSheet.absoluteFill} />}
    <StatusBar style={signedOut ? 'light' : 'dark'} />
    {user && page === 'home' && <View style={screen.top}>
      <Text accessible accessibilityLabel="Atlas" style={screen.brand}>ATLAS</Text>
      <Button title="Conta" secondary onPress={openAccount} />
    </View>}
    <ScrollView key={`${booted}:${user?.id || 'auth'}:${page}`} keyboardShouldPersistTaps="handled"
      contentContainerStyle={[screen.scroll, signedOut && screen.authScroll]}>
      {content}
    </ScrollView>
  </SafeAreaView>
}

export default function App() {
  return <SafeAreaProvider><AtlasApp /></SafeAreaProvider>
}

const screen = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  authSafe: { backgroundColor: '#071426' },
  authScroll: { flexGrow: 1, paddingHorizontal: 18, paddingBottom: 0, maxWidth: 760 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderBottomWidth: 1, borderColor: colors.line, paddingHorizontal: 17, paddingVertical: 8, backgroundColor: '#fff' },
  brand: { color: colors.ink, letterSpacing: 3, fontSize: 19, fontWeight: '900' },
  scroll: { padding: 16, paddingBottom: 32, width: '100%', maxWidth: 630, alignSelf: 'center' },
})
