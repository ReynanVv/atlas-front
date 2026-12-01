import { useEffect, useState } from 'react'
import { BackHandler, View } from 'react-native'
import { AuthHeader, AuthWelcome } from './AuthWelcome.jsx'
import { atlas } from './atlas.js'
import { InviteLookup } from './Invite.jsx'
import { Button, Card, Copy, ErrorText, Field, Heading, Subtitle, styles, useAction } from './ui.jsx'

export default function Auth({ incoming, onLogin, clearInvite }) {
  const [mode, setMode] = useState('welcome')
  const [role, setRole] = useState('student')
  const [picked, setPicked] = useState(null)
  const [fields, setFields] = useState({ name: '', email: '', password: '' })
  const action = useAction()
  const registering = mode === 'register'
  const invited = Boolean(picked)
  const current = mode === 'welcome' && incoming ? 'invite' : mode
  const update = (key) => (value) => setFields((current) => ({ ...current, [key]: value }))

  function submit() {
    action.run(async () => {
      const email = fields.email.trim()
      const password = fields.password
      if (!email.includes('@') || !password) throw new Error('Informe seu e-mail e sua senha.')
      if (registering && (!fields.name.trim() || password.length < 8)) {
        throw new Error('Informe seu nome e uma senha com ao menos 8 caracteres.')
      }
      const result = registering
        ? await atlas.register({
          email, password, name: fields.name.trim(), role: invited ? 'student' : role,
          ...(invited && { inviteToken: picked.code }),
        })
        : await atlas.login({ email, password })
      await onLogin(result, registering ? '' : picked?.code)
    })
  }

  function show(next) {
    action.setError('')
    setMode(next)
  }

  function back() {
    if (action.busy) return
    setPicked(null)
    clearInvite()
    show('welcome')
  }

  useEffect(() => {
    if (current === 'welcome') return
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      back()
      return true
    })
    return () => listener.remove()
  }, [current, action.busy])

  if (current === 'welcome') {
    return <AuthWelcome onLogin={() => show('login')} onRegister={() => show('register')} onInvite={() => show('invite')} />
  }

  return <View style={styles.stack}>
    <AuthHeader />
    {current === 'invite' ? <>
      <InviteLookup key={incoming || 'manual'} incoming={incoming}
        confirmLabel="Continuar com convite" onConfirm={(preview) => {
          setPicked(preview)
          show('register')
        }} />
      <Button title="Voltar" secondary onPress={back} />
    </> : <Card>
      <Button title="Voltar" secondary disabled={action.busy} onPress={back} />
      <Heading>{registering ? 'Criar conta' : 'Entrar no Atlas'}</Heading>
      {invited && <Copy>Convite de {picked.trainerName}. {registering
        ? 'A conta será vinculada como aluno.' : 'Depois de entrar, confirme o vínculo.'}</Copy>}
      {registering && <>
        <Field label="Nome" value={fields.name} maxLength={120} autoComplete="name" onChangeText={update('name')} />
        {!invited && <>
          <Subtitle>Seu perfil</Subtitle>
          <View style={styles.row}>
            <Button title="Aluno" secondary selected={role === 'student'} onPress={() => setRole('student')} />
            <Button title="Treinador" secondary selected={role === 'trainer'} onPress={() => setRole('trainer')} />
          </View>
        </>}
      </>}
      <Field label="E-mail" value={fields.email} autoCapitalize="none" autoCorrect={false}
        autoComplete="email" keyboardType="email-address" onChangeText={update('email')} />
      <Field label="Senha" value={fields.password} secureTextEntry autoCapitalize="none"
        autoComplete={registering ? 'new-password' : 'current-password'} onChangeText={update('password')} />
      <ErrorText>{action.error}</ErrorText>
      <Button title={registering ? 'Criar conta' : 'Entrar'} busy={action.busy} onPress={submit} />
      <Button title={registering ? 'Já tenho conta' : 'Criar uma conta'} secondary disabled={action.busy}
        onPress={() => { action.setError(''); setMode(registering ? 'login' : 'register') }} />
    </Card>}
  </View>
}
