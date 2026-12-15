import React, { useEffect, useState } from 'react'
import { ArrowLeft, Check, ChevronRight, Lock, LogIn, Mail, UserPlus, UserRound } from 'lucide-react'
import { apiRequest } from '../lib/api.js'
import MfaPrompt from './MfaPrompt.jsx'
import GoogleSignInButton from '../ui/GoogleSignInButton.jsx'
import { Logo } from '../ui/Brand.jsx'
import { Badge } from '../ui/StatCards.jsx'

export function InviteOnboarding({ inviteToken, onComplete }) {
  const [mfaPending,setMfaPending]=useState(null)
  const [invite,setInvite]=useState(null)
  const [stage,setStage]=useState('loading')
  const [name,setName]=useState('')
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [code,setCode]=useState('')
  const [verification,setVerification]=useState(false)
  const [auth,setAuth]=useState(null)
  const [days,setDays]=useState([])
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const labels=['D','S','T','Q','Q','S','S']
  const names=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']

  useEffect(()=>{
    let cancelled=false
    apiRequest(`/invitations/resolve/${inviteToken}`)
      .then(data=>{
        if(cancelled)return
        setInvite(data)
        setStage('choice')
      })
      .catch(e=>{if(!cancelled){setError(e.message);setStage('error')}})
    return()=>{cancelled=true}
  },[inviteToken])

  const register=async()=>{
    setBusy(true);setError('')
    try{
      const data=await apiRequest('/auth/register',{method:'POST',body:{
        name,email,password,inviteToken,verificationCode:code
      }})
      if(data.verificationRequired){setVerification(true);return}
      setAuth(data)
      setStage('availability')
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }

  const loginAndAccept=async mfaCode=>{
    setBusy(true);setError('')
    try{
      const data=await apiRequest('/auth/login',{method:'POST',body:{email,password,mfaCode:typeof mfaCode==='string'?mfaCode:undefined}})
      if(data.mfaRequired){setMfaPending({type:'password'});setStage('mfa');return}
      await apiRequest('/invitations/accept-token',{token:data.token,method:'POST',body:{token:inviteToken}})
      const me=await apiRequest('/me',{token:data.token})
      setAuth({token:data.token,user:me.user})
      setStage('availability')
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }

  const googleAccept=async (googleAuth,mfaCode)=>{
    setBusy(true);setError('')
    try{
      const data=await apiRequest('/auth/google',{method:'POST',body:{...googleAuth,inviteToken,mfaCode}})
      if(data.mfaRequired){setMfaPending({type:'google',googleAuth});setStage('mfa');return}
      setAuth({token:data.token,user:data.user})
      setStage('availability')
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }

  const toggleDay=i=>setDays(v=>v.includes(i)?v.filter(x=>x!==i):[...v,i].sort((a,b)=>a-b))

  const finish=async()=>{
    if(!auth)return
    setBusy(true);setError('')
    try{
      await apiRequest('/availability',{token:auth.token,method:'PUT',body:{days}})
      window.history.replaceState({},'',window.location.pathname)
      onComplete(auth.token,auth.user)
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }

  if(stage==='loading')return <div className="auth-screen invite-onboarding"><div className="invite-flow-card"><Logo/><div className="invite-loading"><span className="eyebrow">Convite Atlas</span><h1>Carregando convite...</h1><p>Estamos preparando seu acesso.</p></div></div></div>
  if(stage==='error')return <div className="auth-screen invite-onboarding"><div className="invite-flow-card"><Logo/><div className="auth-error">{error}</div><h2>Não foi possível abrir este convite</h2><p>Peça ao treinador um novo link.</p><button className="auth-primary" onClick={()=>window.location.href=window.location.pathname}>Voltar ao Atlas</button></div></div>

  return <div className="auth-screen invite-onboarding">
    <div className="invite-flow-card">
      <div className="invite-flow-top"><Logo/><Badge>Convite de {invite?.trainerName}</Badge></div>

      {stage==='mfa'&&<MfaPrompt error={error} busy={busy} onCancel={()=>{setMfaPending(null);setPassword('');setStage('choice');setError('')}} onSubmit={val=>mfaPending?.type==='google'?googleAccept(mfaPending.googleAuth,val):loginAndAccept(val)}/>}
      {stage==='choice'&&<>
        <span className="eyebrow">Você foi convidado</span>
        <h1>Treine com {invite?.trainerName}</h1>
        <p>Use sua conta do Atlas ou crie uma nova. Depois você escolherá os dias em que pode treinar.</p>
        {error&&<div className="auth-error" role="alert">{error}</div>}
        <GoogleSignInButton label="Continuar com o Google" disabled={busy} onAuth={googleAccept} onError={setError}/>
        <div className="invite-choice-grid">
          <button className="invite-choice-card" disabled={busy} onClick={()=>{setError('');setStage('register')}}><UserPlus size={24}/><div><strong>Criar minha conta</strong><span>Ainda não uso o Atlas</span></div><ChevronRight size={18}/></button>
          <button className="invite-choice-card" disabled={busy} onClick={()=>{setError('');setStage('login')}}><LogIn size={24}/><div><strong>Já tenho conta</strong><span>Entrar e aceitar convite</span></div><ChevronRight size={18}/></button>
        </div>
      </>}

      {stage==='register'&&<>
        <button className="auth-back invite-back" onClick={()=>setStage('choice')}><ArrowLeft size={17}/> Voltar</button>
        <span className="eyebrow">Primeiro acesso</span>
        <h1>Crie sua conta</h1>
        <p>Ao finalizar o cadastro, você será vinculado automaticamente a {invite?.trainerName}.</p>
        {error&&<div className="auth-error">{error}</div>}
        <label className="field-label">Nome</label>
        <div className="input-wrap"><UserRound size={18}/><input value={name} onChange={e=>setName(e.target.value)} placeholder="Seu nome"/></div>
        <label className="field-label">E-mail</label>
        <div className="input-wrap"><Mail size={18}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="voce@email.com"/></div>
        <label className="field-label">Crie uma senha</label>
        <div className="input-wrap"><Lock size={18}/><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mínimo de 8 caracteres"/></div>
        {verification&&<label className="field-label">Código de confirmação<input inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={e=>setCode(e.target.value)}/></label>}
        <button className="auth-primary auth-submit" disabled={!name||!email||password.length<8||busy||(verification&&code.length!==8)} onClick={register}>{busy?'Criando conta...':verification?'Confirmar e aceitar convite':'Enviar código'} <ChevronRight size={18}/></button>
      </>}

      {stage==='login'&&<>
        <button className="auth-back invite-back" onClick={()=>setStage('choice')}><ArrowLeft size={17}/> Voltar</button>
        <span className="eyebrow">Conta existente</span>
        <h1>Entre para aceitar</h1>
        <p>Use sua conta de aluno do Atlas para aceitar o convite de {invite?.trainerName}.</p>
        {error&&<div className="auth-error">{error}</div>}
        <label className="field-label">E-mail</label>
        <div className="input-wrap"><Mail size={18}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="voce@email.com"/></div>
        <label className="field-label">Senha</label>
        <div className="input-wrap"><Lock size={18}/><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Sua senha"/></div>
        <button className="auth-primary auth-submit" disabled={!email||!password||busy} onClick={loginAndAccept}>{busy?'Entrando...':'Entrar e aceitar convite'} <Check size={18}/></button>
      </>}

      {stage==='availability'&&<>
        <span className="eyebrow">Último passo</span>
        <h1>Quando você pode treinar?</h1>
        <p>Escolha seus dias disponíveis. {invite?.trainerName} verá essa informação para organizar seus treinos.</p>
        {error&&<div className="auth-error">{error}</div>}
        <div className="invite-day-grid">{labels.map((label,i)=><button key={i} className={days.includes(i)?'active':''} onClick={()=>toggleDay(i)}><strong>{label}</strong><small>{names[i]}</small></button>)}</div>
        <div className="invite-availability-summary">{days.length?<><strong>{days.length} dias selecionados</strong><span>{days.map(i=>names[i]).join(' · ')}</span></>:<span>Selecione pelo menos um dia.</span>}</div>
        <button className="auth-primary auth-submit" disabled={!days.length||busy} onClick={finish}>{busy?'Salvando...':'Salvar disponibilidade e entrar'} <Check size={18}/></button>
      </>}
    </div>
  </div>
}

