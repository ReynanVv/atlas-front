import { useCallback, useRef, useState } from 'react'
import { Check, Eye, EyeOff, Lock, Mail, UserRound } from 'lucide-react'
import { apiRequest } from '../lib/api.js'
import MfaPrompt from '../auth/MfaPrompt.jsx'
import PasswordRecovery from '../auth/PasswordRecovery.jsx'
import GoogleSignInButton from './GoogleSignInButton.jsx'
import atlasLogo from '../img/logo.png'

export default function AuthScreen({ onEnter }) {
  const [mfaPending,setMfaPending]=useState(null)
  const [recover,setRecover]=useState(false)
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code,setCode] = useState('')
  const [verification,setVerification] = useState(false)
  const [registerRole, setRegisterRole] = useState('trainer')
  const [googlePending, setGooglePending] = useState(null)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const firstInput = useRef(null)

  const switchMode = nextMode => {
    if (nextMode === mode || busy) return
    setError('')
    setShowPassword(false)
    setGooglePending(null)
    setMode(nextMode)
    setVerification(false);setCode('')
    requestAnimationFrame(() => firstInput.current?.focus())
  }

  const loginReal = async (event,mfaCode) => {
    event?.preventDefault()
    if (busy) return
    setBusy('login')
    setError('')
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password, mfaCode },
      })
      if(data.mfaRequired){setMfaPending({type:'password'});return}
      onEnter(data.token, data.user)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }

  const register = async event => {
    event.preventDefault()
    if (busy) return
    setBusy('register')
    setError('')
    try {
      const data = await apiRequest('/auth/register', {
        method: 'POST',
        body: { name: name.trim(), email: email.trim(), password, role: registerRole, verificationCode: code },
      })
      if(data.verificationRequired){setVerification(true);return}
      onEnter(data.token, data.user)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }

  const submitGoogle = useCallback(async (googleAuth, explicitRole, mfaCode) => {
    if (busy) return
    setBusy('google')
    setError('')
    try {
      const body = explicitRole ? { ...googleAuth, role: explicitRole,mfaCode } : { ...googleAuth,mfaCode }
      const data = await apiRequest('/auth/google', { method: 'POST', body })
      if(data.mfaRequired){setMfaPending({type:'google',googleAuth,explicitRole});return}
      if (data?.needsRole) {
        setGooglePending({ googleAuth, profile: data.profile || {} })
        return
      }
      onEnter(data.token, data.user)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy('')
    }
  }, [busy, onEnter])

  const handleGoogleFromForm = useCallback((googleAuth) => {
    submitGoogle(googleAuth, mode === 'register' ? registerRole : undefined)
  }, [mode, registerRole, submitGoogle])

  const confirmGoogleRole = async event => {
    event.preventDefault()
    if (!googlePending?.googleAuth) return
    await submitGoogle(googlePending.googleAuth, registerRole)
  }

  const passwordReady = password.length >= 8

  if(recover)return <PasswordRecovery onBack={()=>setRecover(false)}/>
  return <div className="auth-screen">
    <main className="auth-layout">
      <section className="auth-editorial">
        <img className="auth-brand-logo" src={atlasLogo} alt="Atlas" />
        <h1>Sustente sua força.<br />Supere seus <em>limites.</em></h1>
        <p>Prescrições sob medida, execução guiada e evolução real entre treinador e aluno.</p>
      </section>

      <section className="auth-form-card" aria-label="Acesso ao Atlas">
        {mfaPending ? <MfaPrompt error={error} busy={Boolean(busy)} onCancel={()=>{setMfaPending(null);setGooglePending(null);setError('');setPassword('')}} onSubmit={value=>mfaPending.type==='google'?submitGoogle(mfaPending.googleAuth,mfaPending.explicitRole,value):loginReal(null,value)}/> : googlePending ? (
          <form className="auth-form-body auth-google-role" onSubmit={confirmGoogleRole} aria-busy={Boolean(busy)}>
            <div className="auth-form-head">
              <h2>Olá, {googlePending.profile.name || 'atleta'}</h2>
              <p>{googlePending.profile.email} · Escolha como quer começar no Atlas.</p>
            </div>
            {error && <div className="auth-error" role="alert">{error}</div>}

            <span className="field-label" id="auth-google-role-label">Perfil inicial</span>
            <div className="auth-role-switch" role="group" aria-labelledby="auth-google-role-label">
              <button
                type="button"
                className={registerRole === 'trainer' ? 'active' : ''}
                aria-pressed={registerRole === 'trainer'}
                onClick={() => setRegisterRole('trainer')}
              >
                Treinador
              </button>
              <button
                type="button"
                className={registerRole === 'student' ? 'active' : ''}
                aria-pressed={registerRole === 'student'}
                onClick={() => setRegisterRole('student')}
              >
                Aluno
              </button>
            </div>

            <button className="auth-primary auth-submit" type="submit" disabled={!!busy}>
              {busy === 'google' ? <><span className="loading-spinner" aria-hidden="true" /> Concluindo...</> : 'Continuar'}
            </button>
            <button
              type="button"
              className="auth-text-cancel"
              disabled={!!busy}
              onClick={() => { setGooglePending(null); setError('') }}
            >
              Usar outra conta
            </button>
          </form>
        ) : <>
          <div className="auth-mode-tabs" role="tablist" aria-label="Tipo de acesso">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'active' : ''}
              disabled={!!busy}
              onClick={() => switchMode('login')}
            >
              Entrar
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={mode === 'register' ? 'active' : ''}
              disabled={!!busy}
              onClick={() => switchMode('register')}
            >
              Criar conta
            </button>
          </div>

          {mode === 'login' ? (
            <form className="auth-form-body" onSubmit={loginReal} aria-busy={Boolean(busy)}>
              <div className="auth-form-head">
                <h2>Bem-vindo de volta</h2>
                <p>Entre com sua conta Google ou e-mail e senha.</p>
              </div>
              {error && <div className="auth-error" role="alert">{error}</div>}

              <GoogleSignInButton
                label="Continuar com o Google"
                disabled={Boolean(busy)}
                onAuth={handleGoogleFromForm}
                onError={setError}
              />

              <label className="field-label" htmlFor="auth-email">E-mail</label>
              <div className="input-wrap">
                <Mail size={17} aria-hidden="true" />
                <input
                  ref={firstInput}
                  id="auth-email"
                  type="email"
                  inputMode="email"
                  required
                  autoCapitalize="none"
                  spellCheck={false}
                  autoComplete="username"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="voce@email.com"
                />
              </div>

              <label className="field-label" htmlFor="auth-password">Senha</label>
              <div className="input-wrap">
                <Lock size={17} aria-hidden="true" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Sua senha"
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  onClick={() => setShowPassword(v => !v)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <button type="button" className="secondary-btn" onClick={()=>setRecover(true)}>Esqueci minha senha</button>
              <button className="auth-primary auth-submit" type="submit" disabled={!!busy}>
                {busy === 'login' ? <><span className="loading-spinner" aria-hidden="true" /> Entrando...</> : 'Entrar'}
              </button>
            </form>
          ) : (
            <form className="auth-form-body" onSubmit={register} aria-busy={Boolean(busy)}>
              <div className="auth-form-head">
                <h2>Crie sua conta</h2>
                <p>Você pode ativar o segundo perfil depois.</p>
              </div>
              {error && <div className="auth-error" role="alert">{error}</div>}

              <span className="field-label" id="auth-role-label">Perfil inicial</span>
              <div className="auth-role-switch" role="group" aria-labelledby="auth-role-label">
                <button
                  type="button"
                  className={registerRole === 'trainer' ? 'active' : ''}
                  aria-pressed={registerRole === 'trainer'}
                  onClick={() => setRegisterRole('trainer')}
                >
                  Treinador
                </button>
                <button
                  type="button"
                  className={registerRole === 'student' ? 'active' : ''}
                  aria-pressed={registerRole === 'student'}
                  onClick={() => setRegisterRole('student')}
                >
                  Aluno
                </button>
              </div>

              <GoogleSignInButton
                label="Criar conta com o Google"
                disabled={Boolean(busy)}
                onAuth={handleGoogleFromForm}
                onError={setError}
              />

              <label className="field-label" htmlFor="auth-name">Nome</label>
              <div className="input-wrap">
                <UserRound size={17} aria-hidden="true" />
                <input
                  ref={firstInput}
                  id="auth-name"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Seu nome"
                />
              </div>

              <label className="field-label" htmlFor="auth-email">E-mail</label>
              <div className="input-wrap">
                <Mail size={17} aria-hidden="true" />
                <input
                  id="auth-email"
                  type="email"
                  inputMode="email"
                  required
                  autoCapitalize="none"
                  spellCheck={false}
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="voce@email.com"
                />
              </div>

              <label className="field-label" htmlFor="auth-password">Senha</label>
              <div className="input-wrap">
                <Lock size={17} aria-hidden="true" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Mínimo de 8 caracteres"
                  autoComplete="new-password"
                  minLength={8}
                  aria-describedby="auth-password-rule"
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  onClick={() => setShowPassword(v => !v)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <small id="auth-password-rule" className={`auth-password-hint ${passwordReady ? 'ok' : ''}`}>
                {passwordReady && <Check size={13} aria-hidden="true" />}
                Mínimo de 8 caracteres
              </small>

              {verification&&<label className="field-label">Código de 8 dígitos enviado ao e-mail<input inputMode="numeric" autoComplete="one-time-code" maxLength={8} pattern="[0-9]{8}" required value={code} onChange={e=>setCode(e.target.value)}/></label>}
              <button className="auth-primary auth-submit" type="submit" disabled={!!busy}>
                {busy === 'register'  ? <><span className="loading-spinner" aria-hidden="true" /> Criando...</> : verification?'Confirmar cadastro':'Enviar código'}
              </button>
            </form>
          )}
        </>}
      </section>
    </main>
  </div>
}

