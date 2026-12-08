import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, AlertCircle, Apple, ArrowLeft, BarChart3, Bell, BookOpen, CalendarDays, Check,
  ChevronDown, ChevronLeft, ChevronRight, CirclePlus, Copy, Clock3, Dumbbell, Flame, History,
  Home, LineChart, ListChecks, Lock, LogIn, LogOut, Mail, Menu, MessageCircle, MoreHorizontal, Pencil,
  Pause, Play, Plus, RotateCcw, Search, Send, Settings, Share2, SkipForward, Sparkles, Star, TimerReset, Trophy,
  Upload, Download, UserMinus, UserPlus, UserRound, UsersRound, Video, X, Zap
} from 'lucide-react'
import { apiBlob, apiRequest, fileToDataUrl, readStoredSession, storeSession } from './lib/api.js'
import { initialsOf } from './lib/format.js'
import { currentPrescription, prescriptionCandidates, workoutPrescriptions } from './lib/prescriptions.js'
import { isExerciseSelected, removeExerciseSelection, toggleExerciseSelection } from './lib/selection.js'
import { normalizeVideoUrl } from './lib/video.js'
import { FeedbackProvider, useActionError, useFeedback } from './ui/FeedbackProvider.jsx'
import AuthScreen from './ui/AuthScreen.jsx'
import CreateExerciseModal from './ui/CreateExerciseModal.jsx'
import ExerciseNameField from './ui/ExerciseNameField.jsx'
import ExerciseSelectionTray from './ui/ExerciseSelectionTray.jsx'
import GoogleSignInButton from './ui/GoogleSignInButton.jsx'
import LoadingStatus from './ui/LoadingStatus.jsx'
import VideoPlayer from './ui/VideoPlayer.jsx'
import atlasLogo from './img/logo.png'


function Logo({ compact = false }) {
  return <div className={`logo ${compact ? 'compact' : ''}`}>
    <img className="logo-image" src={atlasLogo} alt="Atlas"/>
  </div>
}

function Avatar({ initials = 'AS', size = 'md', src = '' }) {
  return <div className={`avatar avatar-${size}`}>{src?<img src={src} alt="" />:initials}</div>
}

function RatingSummary({ average = 0, count = 0, compact = false }) {
  const value=Number(average||0)
  return <div className={`rating-summary ${compact?'compact':''}`}>
    <Star size={compact?14:17} fill={count?'currentColor':'none'}/>
    <strong>{count?value.toFixed(1):'—'}</strong>
    <span>{count?`(${count})`:'Sem avaliações'}</span>
  </div>
}

function RatingInput({ value, onChange, disabled = false }) {
  return <div className="rating-input" role="radiogroup" aria-label="Nota do professor">
    {[1,2,3,4,5].map(star=><button key={star} type="button" disabled={disabled} className={star<=value?'active':''} onClick={()=>onChange(star)} aria-label={`${star} estrela${star===1?'':'s'}`}><Star size={27} fill={star<=value?'currentColor':'none'}/></button>)}
  </div>
}


function Badge({ children, tone = 'green' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

function StatCard({ icon: Icon, label, value, detail }) {
  return <div className="stat-card">
    <div className="stat-icon"><Icon size={19}/></div>
    <div><span>{label}</span><strong>{value}</strong>{detail && <small>{detail}</small>}</div>
  </div>
}

function InviteOnboarding({ inviteToken, onComplete, onDismissInvite }) {
  const [invite,setInvite]=useState(null)
  const [stage,setStage]=useState('loading')
  const [name,setName]=useState('')
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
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
        name,email,password,inviteToken
      }})
      setAuth(data)
      setStage('availability')
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }

  const loginAndAccept=async()=>{
    setBusy(true);setError('')
    try{
      const data=await apiRequest('/auth/login',{method:'POST',body:{email,password}})
      await apiRequest('/invitations/accept-token',{token:data.token,method:'POST',body:{token:inviteToken}})
      const me=await apiRequest('/me',{token:data.token})
      setAuth({token:data.token,user:me.user})
      setStage('availability')
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }

  const googleAccept=async googleAuth=>{
    setBusy(true);setError('')
    try{
      const data=await apiRequest('/auth/google',{method:'POST',body:{...googleAuth,inviteToken}})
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
      if(onDismissInvite)onDismissInvite()
      else window.history.replaceState({},'',window.location.pathname)
      onComplete(auth.token,auth.user)
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }

  if(stage==='loading')return <div className="auth-screen invite-onboarding"><div className="invite-flow-card"><Logo/><div className="invite-loading"><span className="eyebrow">Convite Atlas</span><h1>Carregando convite...</h1><p>Estamos preparando seu acesso.</p></div></div></div>
  if(stage==='error')return <div className="auth-screen invite-onboarding"><div className="invite-flow-card"><Logo/><div className="auth-error">{error}</div><h2>Não foi possível abrir este convite</h2><p>Peça ao treinador um novo link.</p><button className="auth-primary" onClick={onDismissInvite || (()=>window.location.href=window.location.pathname)}>Voltar ao Atlas</button></div></div>

  return <div className="auth-screen invite-onboarding">
    <div className="invite-flow-card">
      <div className="invite-flow-top"><Logo/><Badge>Convite de {invite?.trainerName}</Badge></div>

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
        <button className="auth-primary auth-submit" disabled={!name||!email||password.length<8||busy} onClick={register}>{busy?'Criando conta...':'Criar conta e aceitar convite'} <ChevronRight size={18}/></button>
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

function Topbar({ profile, page, setPage, user, token, onUserChange, onGoHome, onOpenReviews, onOpenAccount }) {
  const [profileOpen,setProfileOpen]=useState(false)
  const [notificationsOpen,setNotificationsOpen]=useState(false)
  const [notifications,setNotifications]=useState([])
  const [busy,setBusy]=useState('')
  const [error,setError]=useState('')
  const barRef=useRef(null)

  const loadNotifications=async()=>{
    try{setNotifications(await apiRequest('/notifications',{token}))}catch{}
  }
  useEffect(()=>{loadNotifications()},[token,profile])

  useEffect(()=>{
    if(!profileOpen&&!notificationsOpen)return
    const onPointerDown=event=>{
      if(barRef.current&&!barRef.current.contains(event.target)){
        setProfileOpen(false)
        setNotificationsOpen(false)
      }
    }
    const onKeyDown=event=>{
      if(event.key==='Escape'){
        setProfileOpen(false)
        setNotificationsOpen(false)
      }
    }
    document.addEventListener('pointerdown',onPointerDown)
    document.addEventListener('keydown',onKeyDown)
    return()=>{
      document.removeEventListener('pointerdown',onPointerDown)
      document.removeEventListener('keydown',onKeyDown)
    }
  },[profileOpen,notificationsOpen])

  const switchProfile=async(next)=>{
    if(next===profile){setProfileOpen(false);return}
    setBusy('profile');setError('')
    try{
      const data=await apiRequest('/profiles/active',{token,method:'PUT',body:{profile:next}})
      const me=await apiRequest('/me',{token})
      onUserChange(me.user||data.user)
      setProfileOpen(false)
    }catch(e){setError(e.message)}finally{setBusy('')}
  }

  const addProfile=async(next)=>{
    setBusy('profile');setError('')
    try{
      await apiRequest('/profiles',{token,method:'POST',body:{profile:next}})
      await apiRequest('/profiles/active',{token,method:'PUT',body:{profile:next}})
      const me=await apiRequest('/me',{token})
      onUserChange(me.user)
      setProfileOpen(false)
    }catch(e){setError(e.message)}finally{setBusy('')}
  }

  const unread=notifications.filter(n=>!n.readAt).length
  const profiles=user?.profiles || [profile]
  const other=profile==='trainer'?'student':'trainer'
  const roleLabel=profile==='student'?'Aluno':'Treinador'
  const homePage=profile==='trainer'?'dashboard':'home'
  const todayLabel=useMemo(()=>new Intl.DateTimeFormat('pt-BR',{weekday:'short',day:'numeric',month:'short'}).format(new Date()).replace(/\./g,'').replace(/^./,c=>c.toUpperCase()),[])
  const mobileMeta={
    home:{title:todayLabel,subtle:true},
    dashboard:{title:todayLabel,subtle:true},
    trainers:{title:'Professores'},
    history:{title:'Histórico'},
    progress:{title:'Evolução'},
    messages:{title:'Chat'},
    students:{title:'Alunos'},
    workouts:{title:'Treinos'},
    library:{title:'Biblioteca'},
    account:{title:'Ajustes',backTo:homePage},
    reviews:{title:'Avaliações',backTo:'dashboard'},
    studentDetail:{title:'Aluno',backTo:'students'},
    builder:{title:'Prescrição',backTo:'workouts'},
    templateBuilder:{title:'Modelo',backTo:'workouts'}
  }[page]||{title:todayLabel,subtle:true}

  return <header ref={barRef} className="topbar">
    <button type="button" className="topbar-brand" aria-label="Ir para o início" onClick={()=>{setProfileOpen(false);setNotificationsOpen(false);onGoHome?.()}}>
      <Logo compact/>
    </button>
    <div className="topbar-mobile-context">
      {mobileMeta.backTo&&<button type="button" className="topbar-back-btn" aria-label="Voltar" onClick={()=>{setProfileOpen(false);setNotificationsOpen(false);setPage?.(mobileMeta.backTo)}}><ChevronLeft size={19}/></button>}
      <span className={mobileMeta.subtle?'topbar-page-title subtle':'topbar-page-title'}>{mobileMeta.title}</span>
    </div>
    <div className="topbar-actions">
      <div className="topbar-popover-wrap">
        <button type="button" aria-label="Notificações" aria-expanded={notificationsOpen} className={notificationsOpen?'bell-action active':'bell-action'} onClick={()=>{setNotificationsOpen(v=>!v);setProfileOpen(false);loadNotifications()}}><Bell size={18}/>{unread>0&&<span className="notification-count">{unread>9?'9+':unread}</span>}</button>
        {notificationsOpen&&<div className="topbar-popover notification-popover">
          <div className="popover-head"><strong>Notificações</strong><button type="button" onClick={async()=>{await apiRequest('/notifications/read-all',{token,method:'POST'});await loadNotifications()}}>Marcar lidas</button></div>
          <div className="notification-list">{notifications.length?notifications.slice(0,12).map(n=><button type="button" key={n.id} className={n.readAt?'':'unread'} onClick={async()=>{if(!n.readAt)await apiRequest(`/notifications/${n.id}/read`,{token,method:'POST'});await loadNotifications()}}><strong>{n.title}</strong><span>{n.body}</span><small>{new Date(n.createdAt).toLocaleString('pt-BR')}</small></button>):<div className="empty-popover">Nenhuma notificação.</div>}</div>
        </div>}
      </div>
      <div className="profile-switch topbar-popover-wrap">
        <button type="button" aria-label="Menu da conta" aria-expanded={profileOpen} className={profileOpen?'profile-trigger active':'profile-trigger'} onClick={()=>{setProfileOpen(v=>!v);setNotificationsOpen(false)}}>
          <Avatar initials={initialsOf(user?.name)} size="sm" src={user?.avatarUrl}/>
          {profiles.length>1&&<em className="topbar-role-pill">{roleLabel}</em>}
          <span><small>{roleLabel}</small><strong>{user?.name}</strong></span>
          <ChevronDown size={15} className={profileOpen?'topbar-chevron open':'topbar-chevron'}/>
        </button>
        {profileOpen&&<div className="topbar-popover profile-popover">
          <div className="profile-popover-user"><Avatar initials={initialsOf(user?.name)} size="md" src={user?.avatarUrl}/><div><strong>{user?.name}</strong><small>{user?.email}</small></div></div>
          {error&&<div className="popover-error">{error}</div>}
          <div className="profile-options">
            {profiles.includes('trainer')&&<button type="button" className={profile==='trainer'?'active':''} disabled={!!busy} onClick={()=>switchProfile('trainer')}><UsersRound size={16}/> Treinador</button>}
            {profiles.includes('student')&&<button type="button" className={profile==='student'?'active':''} disabled={!!busy} onClick={()=>switchProfile('student')}><UserRound size={16}/> Aluno</button>}
            {!profiles.includes(other)&&<button type="button" disabled={!!busy} onClick={()=>addProfile(other)}><CirclePlus size={16}/> Ativar perfil {other==='trainer'?'Treinador':'Aluno'}</button>}
            {profile==='trainer'&&<button type="button" onClick={()=>{setProfileOpen(false);onOpenReviews()}}><Star size={16}/> Avaliações</button>}
            <button type="button" onClick={()=>{setProfileOpen(false);onOpenAccount?.()}}><Settings size={16}/> Ajustes</button>
          </div>
        </div>}
      </div>
    </div>
  </header>
}

function SideNav({ profile, page, setPage }) {
  const student = [
    ['home', Home, 'Início'], ['trainers', UserPlus, 'Professores'], ['history', History, 'Histórico'], ['progress', LineChart, 'Evolução'], ['messages', MessageCircle, 'Mensagens']
  ]
  const trainer = [
    ['dashboard', BarChart3, 'Visão geral'], ['students', UsersRound, 'Alunos'], ['workouts', Dumbbell, 'Treinos'], ['reviews', Star, 'Avaliações'], ['library', BookOpen, 'Exercícios'], ['messages', MessageCircle, 'Mensagens']
  ]
  const items = profile === 'student' ? student : trainer
  return <aside className="side-nav">
    <nav>{items.map(([key, Icon, label]) =>
      <button key={key} className={page === key ? 'active' : ''} onClick={() => setPage(key)}><Icon size={19}/><span>{label}</span></button>
    )}</nav>
    <button className={page==='account'?'side-settings active':'side-settings'} onClick={()=>setPage('account')}><Settings size={19}/><span>Ajustes</span></button>
  </aside>
}

function BottomNav({ profile, page, setPage, onCreateWorkout, onCreateTemplate }) {
  const [createOpen,setCreateOpen]=useState(false)
  useEffect(()=>{setCreateOpen(false)},[page,profile])
  useEffect(()=>{
    if(!createOpen)return
    const onKeyDown=event=>{if(event.key==='Escape')setCreateOpen(false)}
    document.addEventListener('keydown',onKeyDown)
    return()=>document.removeEventListener('keydown',onKeyDown)
  },[createOpen])

  const student = [['home', Home, 'Início'], ['trainers', UserPlus, 'Professores'], ['history', History, 'Histórico'], ['progress', LineChart, 'Evolução'], ['messages', MessageCircle, 'Chat']]
  const trainer = [['dashboard', BarChart3, 'Painel'], ['students', UsersRound, 'Alunos'], ['create', Plus, 'Criar'], ['library', BookOpen, 'Biblioteca'], ['messages', MessageCircle, 'Chat']]
  const isWorkoutFlow=page==='builder'||page==='templateBuilder'||page==='workouts'

  return <>
    {profile==='trainer'&&createOpen&&<>
      <div className="bottom-nav-sheet-backdrop" onClick={()=>setCreateOpen(false)} aria-hidden="true"/>
      <div className="bottom-nav-sheet" role="menu" aria-label="Criar treino">
        <div className="bottom-nav-sheet-head">
          <span>Criar treino</span>
          <button type="button" className="bottom-nav-sheet-close" aria-label="Fechar" onClick={()=>setCreateOpen(false)}><X size={16}/></button>
        </div>
        <button type="button" role="menuitem" className="bottom-nav-sheet-option" onClick={()=>{setCreateOpen(false);onCreateWorkout?.()}}>
          <span className="bottom-nav-sheet-icon"><Dumbbell size={18}/></span>
          <div><strong>Treino para aluno</strong><small>Prescrever plano para um aluno específico</small></div>
          <ChevronRight size={16}/>
        </button>
        <button type="button" role="menuitem" className="bottom-nav-sheet-option" onClick={()=>{setCreateOpen(false);onCreateTemplate?.()}}>
          <span className="bottom-nav-sheet-icon"><ListChecks size={18}/></span>
          <div><strong>Treino template</strong><small>Criar modelo reutilizável para vários alunos</small></div>
          <ChevronRight size={16}/>
        </button>
        <button type="button" role="menuitem" className="bottom-nav-sheet-link" onClick={()=>{setCreateOpen(false);setPage('workouts')}}>
          <span>Ver treinos e templates</span>
          <ChevronRight size={15}/>
        </button>
      </div>
    </>}
    <nav aria-label="Navegação principal" className={`bottom-nav bottom-nav-${profile}`}>{(profile === 'student' ? student : trainer).map(([key, Icon, label]) => {
      if (profile === 'trainer' && key === 'create') {
        return <button key={key} type="button" aria-label="Criar treino" aria-haspopup="menu" aria-expanded={createOpen} className={`bottom-nav-cta${createOpen?' open':''}${isWorkoutFlow?' current':''}`} onClick={()=>setCreateOpen(v=>!v)}>
          <span className="bottom-nav-cta-fab" aria-hidden="true"><Plus size={22} strokeWidth={2.6}/></span>
        </button>
      }
      const active = page === key
      return <button key={key} type="button" aria-label={label} aria-current={active?'page':undefined} className={active ? 'active' : ''} onClick={() => {setCreateOpen(false);setPage(key)}}><span className="bottom-nav-icon" aria-hidden="true"><Icon size={20} strokeWidth={active ? 2.35 : 1.85}/></span><span>{label}</span></button>
    })}</nav>
  </>
}

function StudentHome({ setPage, token, user, backend, refreshBackend, onOpenWorkout, onFindTrainers }) {
  const [routineOpen, setRoutineOpen] = useState(false)
  const [routineDays, setRoutineDays] = useState(backend.availability || [])
  const [busy,setBusy]=useState('')
  const setError=useActionError()
  const feedback=useFeedback()
  const labels = ['D','S','T','Q','Q','S','S']
  const names = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']
  const workouts = backend.workouts || []
  const todayDay = new Date().getDay()
  const todayLabel = names[todayDay]
  const allPlans = prescriptionCandidates(workouts)
  const todayPlans = allPlans.filter(({ prescription }) => (prescription.scheduledDays || []).includes(todayDay))
  const todayPending = todayPlans.filter(({ prescription }) => prescription.status !== 'Realizado')
  const todayCompleted = todayPlans.filter(({ prescription }) => prescription.status === 'Realizado')
  const overduePlans = allPlans.filter(({ prescription }) => prescription.status === 'Não Realizado')
  const hasTodayWorkout = todayPending.length > 0
  const doneToday = !hasTodayWorkout && todayCompleted.length > 0
  const isRestDay = !hasTodayWorkout && !doneToday && workouts.length > 0
  const selected = todayPending[0] || currentPrescription(workouts, todayDay)
  const currentWorkout = selected?.workout || null
  const currentPlan = selected?.prescription || null
  const inProgressToday = Boolean(hasTodayWorkout && currentPlan?.latestSession && !currentPlan.latestSession.completedAt)
  const completedCount = Number(backend.progress?.summary?.completedWorkouts || 0)
  const firstName = String(user?.name || '').trim().split(/\s+/)[0] || 'atleta'
  const planExercises = currentPlan?.exercises || []
  const visibleExercises = planExercises.slice(0, 4)
  const hiddenExerciseCount = Math.max(0, planExercises.length - visibleExercises.length)
  const totalSets = planExercises.reduce((sum, e) => sum + Number(e.sets || 0), 0)
  const scheduledLabel = (currentPlan?.scheduledDays || []).map(d=>names[d]).join(' · ') || 'Livre'
  const overdueNote = overduePlans.length ? ` Você também tem ${overduePlans.length===1?'1 treino atrasado':`${overduePlans.length} treinos atrasados`}.` : ''
  const heroSubtitle = hasTodayWorkout
    ? (inProgressToday
      ? `Você já começou o treino de hoje (${todayLabel}). Continue de onde parou.`
      : `Hoje (${todayLabel}) você tem ${todayPending.length===1?'1 treino':`${todayPending.length} treinos`} para fazer.${overdueNote}`)
    : doneToday
      ? `Missão cumprida! Você já concluiu o treino de hoje (${todayLabel}).${overdueNote}`
      : isRestDay
        ? (overduePlans.length
          ? `Hoje (${todayLabel}) é dia de descanso, mas você tem ${overduePlans.length===1?'1 treino atrasado':`${overduePlans.length} treinos atrasados`} para colocar em dia.`
          : `Hoje (${todayLabel}) é dia de descanso. Sem treino obrigatório hoje.`)
        : 'Defina sua rotina e conecte-se a um treinador para receber treinos.'

  useEffect(()=>{ setRoutineDays(backend.availability || []) },[backend.availability])
  const toggleDay = i => setRoutineDays(v => v.includes(i) ? v.filter(x => x !== i) : [...v, i].sort((a,b)=>a-b))

  const saveAvailability = async () => {
    setBusy('availability');setError('')
    try {
      await apiRequest('/availability',{token,method:'PUT',body:{days:routineDays}})
      await refreshBackend()
      setRoutineOpen(false)
      feedback.success('Disponibilidade salva','Seus treinadores já podem usar esses dias nas prescrições.',{key:'availability-saved'})
    } catch(e) { setError(e.message) } finally { setBusy('') }
  }

  return <div className="page-stack home-page">
    <section className="welcome-row home-header">
      <div>
        <span className="eyebrow">Seu espaço de treino</span>
        <h1>Olá, {firstName}</h1>
        <p>{heroSubtitle}</p>
      </div>
      <div className="streak-card">
        <span className="streak-icon" aria-hidden="true"><Flame size={19}/></span>
        <span><strong>{completedCount}</strong><small>{completedCount===1?'sessão concluída':'sessões concluídas'}</small></span>
      </div>
    </section>

    {doneToday ? <section className="today-card today-card-hero empty-today-card">
      <div className="today-main">
        <div className="today-meta">
          <Badge tone="green">Concluído hoje · {todayLabel}</Badge>
          {todayCompleted.length>0 && <span><Check size={14}/> {todayCompleted[0].workout.name}</span>}
        </div>
        <h2>Treino de hoje finalizado</h2>
        <p>Você concluiu {todayCompleted[0]?.workout?.name || 'seu treino de hoje'}. Bom descanso até a próxima sessão.{currentWorkout&&currentPlan&&currentPlan.status!=='Realizado' ? ` Próximo treino: ${currentWorkout.name} (${scheduledLabel}).` : ''}</p>
        <div className="today-hero-actions">
          <button className="today-cta-btn secondary" onClick={()=>setPage('history')}><History size={17}/> Ver histórico</button>
        </div>
      </div>
    </section> : currentWorkout&&currentPlan ? <section className="today-card today-card-hero">
      <div className="today-main">
        <div className="today-meta">
          <Badge tone={hasTodayWorkout ? 'green' : 'gray'}>{hasTodayWorkout ? (inProgressToday ? `Em andamento · Hoje (${todayLabel})` : `Treino de hoje · ${todayLabel}`) : `Dia de descanso · Hoje (${todayLabel})`}</Badge>
          <span><Clock3 size={14}/> {currentPlan.estimatedMinutes||0} min</span>
          {!hasTodayWorkout && <span><CalendarDays size={14}/> Próximo: {scheduledLabel}</span>}
        </div>
        <h2>{hasTodayWorkout ? currentWorkout.name : 'Hoje é dia de descanso'}</h2>
        <p>{hasTodayWorkout ? (currentPlan.notes || currentWorkout.description || currentWorkout.notes || `${currentPlan.name} preparada pelo seu treinador.`) : `Seu próximo treino agendado é ${currentWorkout.name} (${scheduledLabel}). Se quiser, você pode antecipar agora.`}</p>
        <div className="coach-line"><Avatar initials={initialsOf(currentWorkout.trainerName)} size="sm" src={currentWorkout.trainerAvatarUrl}/><span>Prescrito por <strong>{currentWorkout.trainerName || 'Treinador'}</strong></span></div>
        <div className="today-exercise-list">
          {visibleExercises.map((ex,idx)=><div key={ex.id||idx}><span>{idx+1}</span><div><strong>{ex.name}</strong><small>{ex.sets} séries · {ex.reps} reps{Number(ex.suggestedWeight||0)>0 ? ` · ${Number(ex.suggestedWeight).toFixed(1)} kg` : ''} · {ex.restSeconds}s</small></div></div>)}
          {hiddenExerciseCount>0 && <div className="today-exercise-more">+{hiddenExerciseCount} exercício{hiddenExerciseCount===1?'':'s'} na sessão completa</div>}
        </div>
        {currentPlan.status!=='Realizado' && <button className={`today-cta-btn${hasTodayWorkout?'':' secondary'}`} onClick={() => onOpenWorkout(currentWorkout.id,currentPlan.id)}><Play size={18} fill="currentColor"/> {hasTodayWorkout ? (inProgressToday ? 'Continuar treino de hoje' : 'Iniciar treino de hoje') : 'Antecipar próximo treino'}</button>}
        {todayPending.length>1 && <small className="today-more-note">+{todayPending.length-1} outro treino agendado para hoje em “Meus treinos”.</small>}
      </div>
      <aside className="today-summary-col" aria-label="Resumo da prescrição">
        <div className="today-metric-box"><span>Exercícios</span><strong>{planExercises.length}</strong></div>
        <div className="today-metric-box"><span>Séries totais</span><strong>{totalSets}</strong></div>
        <div className="today-metric-box"><span>Dias agendados</span><strong>{scheduledLabel}</strong></div>
      </aside>
    </section> : <section className="today-card today-card-hero empty-today-card">
      <div className="today-main">
        <div className="today-meta"><Badge tone="light">Sem prescrição</Badge></div>
        <h2>Nenhum treino recebido ainda</h2>
        <p>Encontre um professor público ou use o link de convite de um treinador privado para começar.</p>
        <button className="today-cta-btn" onClick={()=>onFindTrainers?onFindTrainers():setPage('trainers')}><UserPlus size={17}/> Encontrar professores</button>
      </div>
    </section>}

    {overduePlans.length>0 && <section className="panel overdue-panel" aria-label="Treinos atrasados">
      <div className="overdue-panel-head">
        <span className="overdue-panel-icon" aria-hidden="true"><AlertCircle size={18}/></span>
        <div>
          <h3>{overduePlans.length===1 ? '1 treino atrasado' : `${overduePlans.length} treinos atrasados`}</h3>
          <p>Toque em um treino abaixo para colocar em dia.</p>
        </div>
      </div>
      <div className="overdue-panel-list">
        {overduePlans.map(({ workout, prescription }) => <button key={`${workout.id}-${prescription.id||prescription.name}`} type="button" className="overdue-item-btn" onClick={() => onOpenWorkout(workout.id, prescription.id)}>
          <div>
            <strong>{workout.name} · {prescription.name}</strong>
            <small>Era para {(prescription.scheduledDays||[]).map(d=>names[d]).join(' · ')||'dia anterior'} · {prescription.estimatedMinutes||0} min · {prescription.exercises?.length||0} {(prescription.exercises?.length||0)===1?'exercício':'exercícios'}</small>
          </div>
          <span className="overdue-action-pill">Fazer agora</span>
          <ChevronRight size={16}/>
        </button>)}
      </div>
    </section>}

    <div className="section-title"><div><h2>Meus treinos</h2><p>Cada treino pode reunir várias prescrições.</p></div><button onClick={() => setPage('history')}>Ver histórico <ChevronRight size={16}/></button></div>
    <section className="panel workout-plan-list">
      {workouts.length?workouts.map(w=>{const plans=workoutPrescriptions(w);return <article className="student-workout-plan" key={w.id}><div className="student-workout-plan-head"><div><strong>{w.name}</strong><small><Avatar initials={initialsOf(w.trainerName)} size="xs" src={w.trainerAvatarUrl}/>{w.trainerName}</small></div><Badge tone="light">{plans.length} {plans.length===1?'prescrição':'prescrições'}</Badge></div>
        <div className="student-prescription-list">{plans.map(p=>{const isPlanToday=(p.scheduledDays||[]).includes(todayDay);const isOverdue=p.status==='Não Realizado';const exCount=p.exercises?.length||0;return <button key={p.id||p.name} className={isOverdue?'prescription-overdue':undefined} disabled={p.status==='Realizado'} onClick={()=>onOpenWorkout(w.id,p.id)}><div><strong>{p.name}{isPlanToday&&<span className="today-inline-pill">Hoje</span>}{isOverdue&&<span className="overdue-inline-pill">Atrasado</span>}</strong><small>{(p.scheduledDays||[]).map(d=>names[d]).join(' · ')||'Sem dias'} · {p.estimatedMinutes||0} min · {exCount} {exCount===1?'exercício':'exercícios'}</small></div><Badge tone={p.status==='Realizado'?'green':isOverdue?'warn':'light'}>{isOverdue?'Atrasado':p.status}</Badge><ChevronRight size={17}/></button>})}</div>
      </article>}):<div className="empty-state">Nenhum treino prescrito ainda.</div>}
    </section>

    <div className="grid-2">
      <section className="panel routine-card">
        <div className="panel-head"><div><h3>Minha rotina</h3><p>Você escolhe quando pode treinar; cada prescrição usa alguns desses dias.</p></div><CalendarDays size={20}/></div>
        <div className="routine-days">{labels.map((d,i) => <span key={i} className={routineDays.includes(i) ? 'active' : ''}>{d}</span>)}</div>
        <div className="routine-copy"><strong>{routineDays.length} dias por semana</strong><span>{routineDays.map(i => names[i]).join(' · ') || 'Nenhum dia selecionado'}</span></div>
        <button className="secondary-btn compact" onClick={() => setRoutineOpen(true)}>Editar disponibilidade</button>
      </section>
      <section className="panel"><div className="panel-head"><div><h3>Resumo</h3><p>Dados do seu fluxo atual.</p></div><Trophy size={20}/></div><div className="month-summary"><div className="progress-ring" style={{'--progress':`${Math.min(100,completedCount*10)}%`}}><span>{completedCount}</span></div><div><strong>{completedCount} sessão(ões) concluída(s)</strong><span>As execuções concluídas ficam registradas no seu histórico.</span></div></div></section>
    </div>

    {routineOpen && <div className="modal-backdrop" onClick={() => setRoutineOpen(false)}><div className="standard-modal" onClick={e => e.stopPropagation()}>
      <button className="modal-close" onClick={() => setRoutineOpen(false)}><X size={18}/></button><div className="modal-icon"><CalendarDays size={23}/></div><h2>Escolha sua rotina</h2><p>Selecione os dias em que você consegue treinar.</p>
      <div className="weekday-picker routine-picker">{labels.map((d,i)=><button key={i} className={routineDays.includes(i)?'active':''} onClick={()=>toggleDay(i)}>{d}</button>)}</div>
      <button className="primary-btn full" disabled={!routineDays.length || busy==='availability'} onClick={saveAvailability}>{busy==='availability'?'Salvando...':'Salvar disponibilidade'} <Check size={17}/></button>
    </div></div>}
  </div>
}

function WorkoutExecution({ setPage, token, workout, initialPrescriptionId = '', refreshBackend }) {
  const prescriptions=workoutPrescriptions(workout)
  const [prescriptionId,setPrescriptionId]=useState(initialPrescriptionId||prescriptions[0]?.id||'')
  const [session,setSession]=useState(null)
  const [drafts,setDrafts]=useState({})
  const [saved,setSaved]=useState({})
  const [currentStep,setCurrentStep]=useState(0)
  const [restMode,setRestMode]=useState(false)
  const [timerSeconds,setTimerSeconds]=useState(0)
  const [timerRunning,setTimerRunning]=useState(false)
  const [showSummary,setShowSummary]=useState(false)
  const [showNote,setShowNote]=useState(false)
  const [workoutPaused,setWorkoutPaused]=useState(false)
  const [touchStart,setTouchStart]=useState(null)
  const [loading,setLoading]=useState(false)
  const [busy,setBusy]=useState('')
  const [error,setError]=useState('')
  const [finalNotes,setFinalNotes]=useState('')
  const [videoSrc,setVideoSrc]=useState('')
  const [videoLoading,setVideoLoading]=useState(false)
  const videoRef=useRef(null)
  const touchedWeightRef=useRef(new Set())
  const feedback=useFeedback()
  const prescription=prescriptions.find(p=>p.id===prescriptionId)||null

  useEffect(()=>{
    if(initialPrescriptionId)setPrescriptionId(initialPrescriptionId)
    else if(prescriptions.length===1)setPrescriptionId(prescriptions[0].id)
  },[workout?.id,initialPrescriptionId])

  useEffect(()=>{
    let cancelled=false
    const loadSession=async()=>{
      if(!workout||!prescriptionId){setSession(null);return}
      setLoading(true);setError('')
      try{
        const latest=prescription?.latestSession
        const started=latest&&!latest.completedAt?latest:await apiRequest(`/workouts/${workout.id}/start`,{token,method:'POST',body:{prescriptionId}})
        const data=await apiRequest(`/sessions/${started.id}`,{token})
        if(cancelled)return
        const nextDrafts={},nextSaved={},flat=[]
        touchedWeightRef.current=new Set()
        for(const ex of data.exercises||[]){
          const exLogs=(data.logs||[]).filter(item=>item.exerciseId===ex.id)
          let carryWeight=ex.lastWeight!=null?ex.lastWeight:ex.suggestedWeight
          for(let n=1;n<=ex.sets;n++){
            const log=exLogs.find(item=>item.setNumber===n)
            const key=`${ex.id}:${n}`
            const weightValue=log?.weight??carryWeight
            if(log?.completed&&Number(log.weight)>0)carryWeight=log.weight
            nextDrafts[key]={reps:log?.reps??ex.reps,weight:weightValue,notes:log?.notes||''}
            if(log?.completed)nextSaved[key]=true
            flat.push(key)
          }
        }
        const firstPending=flat.findIndex(key=>!nextSaved[key])
        setSession(data)
        setDrafts(nextDrafts)
        setSaved(nextSaved)
        setCurrentStep(firstPending<0?Math.max(0,flat.length-1):firstPending)
        setShowSummary(firstPending<0&&flat.length>0)
        setFinalNotes(data.notes||'')
      }catch(e){if(!cancelled)setError(e.message)}
      finally{if(!cancelled)setLoading(false)}
    }
    loadSession()
    return()=>{cancelled=true}
  },[workout?.id,prescriptionId])

  const exercises=session?.exercises||[]
  const steps=exercises.flatMap((exercise,exerciseIndex)=>
    Array.from({length:Number(exercise.sets||0)},(_,i)=>({
      key:`${exercise.id}:${i+1}`,
      exercise,
      exerciseIndex,
      setNumber:i+1,
    }))
  )
  const step=steps[currentStep]||null
  const activeExercise=step?.exercise||null
  const savedCount=Object.values(saved).filter(Boolean).length
  const totalSets=steps.length
  const percent=totalSets?Math.round(savedCount/totalSets*100):0

  useEffect(()=>{
    let cancelled=false
    let blobUrl=''
    const loadVideo=async()=>{
      setVideoSrc('')
      if(!activeExercise)return
      if(activeExercise.videoUrl){setVideoSrc(activeExercise.videoUrl);return}
      if(!activeExercise.exerciseId)return
      setVideoLoading(true)
      try{
        const blob=await apiBlob(`/exercises/${activeExercise.exerciseId}/video`,token)
        if(cancelled)return
        blobUrl=URL.createObjectURL(blob)
        setVideoSrc(blobUrl)
      }catch{
        if(!cancelled)setVideoSrc('')
      }finally{
        if(!cancelled)setVideoLoading(false)
      }
    }
    loadVideo()
    return()=>{cancelled=true;if(blobUrl)URL.revokeObjectURL(blobUrl)}
  },[activeExercise?.id,activeExercise?.videoUrl,activeExercise?.exerciseId,token])

  useEffect(()=>{
    if(!restMode||!timerRunning||workoutPaused)return
    if(timerSeconds<=0){
      setTimerRunning(false)
      setRestMode(false)
      setCurrentStep(v=>Math.min(steps.length-1,v+1))
      return
    }
    const id=setInterval(()=>setTimerSeconds(v=>Math.max(0,v-1)),1000)
    return()=>clearInterval(id)
  },[restMode,timerRunning,timerSeconds,steps.length,workoutPaused])

  const updateDraft=(key,field,value)=>{
    if(field==='weight')touchedWeightRef.current.add(key)
    setDrafts(v=>({...v,[key]:{...v[key],[field]:value}}))
    setSaved(v=>({...v,[key]:false}))
  }

  const completeSet=async()=>{
    if(!session||!step)return
    const draft=drafts[step.key]||{}
    const savedWeight=Number(draft.weight)||0
    const savedReps=Number(draft.reps)||0
    setBusy(step.key);setError('')
    try{
      await apiRequest(`/sessions/${session.id}/exercises/${step.exercise.id}/sets/${step.setNumber}`,{
        token,method:'PUT',
        body:{reps:savedReps,weight:savedWeight,notes:draft.notes||''}
      })
      setSaved(v=>({...v,[step.key]:true}))
      if(String(draft.weight??'').trim()!==''){
        setDrafts(current=>{
          const next={...current}
          for(let n=step.setNumber+1;n<=Number(step.exercise.sets||0);n++){
            const nextKey=`${step.exercise.id}:${n}`
            if(!saved[nextKey]&&!touchedWeightRef.current.has(nextKey)){
              next[nextKey]={...next[nextKey],weight:savedWeight}
            }
          }
          return next
        })
      }
      if(currentStep>=steps.length-1){
        setShowSummary(true)
        return
      }
      const rest=Math.max(0,Number(step.exercise.restSeconds)||0)
      if(rest){
        setTimerSeconds(rest)
        setTimerRunning(true)
        setRestMode(true)
      }else{
        setCurrentStep(v=>Math.min(steps.length-1,v+1))
      }
    }catch(e){setError(e.message)}
    finally{setBusy('')}
  }

  const finish=async()=>{
    if(!session)return
    setBusy('finish');setError('')
    try{
      await apiRequest(`/sessions/${session.id}/complete`,{token,method:'POST',body:{notes:finalNotes}})
      await refreshBackend()
      feedback.success('Treino concluído','Sua execução foi salva no histórico.',{key:'workout-completed'})
      setPage('home')
    }catch(e){setError(e.message)}
    finally{setBusy('')}
  }

  const pauseWorkout=()=>{
    videoRef.current?.pause()
    setWorkoutPaused(true)
  }

  const resumeWorkout=()=>{
    setWorkoutPaused(false)
  }

  const goToStep=index=>{
    if(!steps.length)return
    setRestMode(false);setTimerRunning(false);setShowSummary(false)
    setCurrentStep(Math.max(0,Math.min(steps.length-1,index)))
  }

  const nextStep=()=>{
    if(currentStep<steps.length-1)goToStep(currentStep+1)
    else if(savedCount===totalSets)setShowSummary(true)
  }

  const previousStep=()=>goToStep(currentStep-1)

  const onTouchEnd=e=>{
    if(touchStart===null||restMode||showSummary||workoutPaused)return
    const diff=e.changedTouches[0].clientX-touchStart
    setTouchStart(null)
    if(Math.abs(diff)<55)return
    if(diff>0)previousStep()
    else nextStep()
  }

  const timerText=`${String(Math.floor(timerSeconds/60)).padStart(2,'0')}:${String(timerSeconds%60).padStart(2,'0')}`
  const nextStepData=steps[Math.min(steps.length-1,currentStep+1)]
  const currentExerciseSetCount=activeExercise?Number(activeExercise.sets||0):0
  const allSaved=totalSets>0&&savedCount===totalSets

  if(!workout)return <div className="page-stack"><button className="back-link" onClick={()=>setPage('home')}><ArrowLeft size={17}/> Voltar</button><section className="panel empty-state"><h2>Nenhum treino selecionado</h2></section></div>
  if(!prescriptionId&&prescriptions.length>1)return <div className="page-stack"><button className="back-link" onClick={()=>setPage('home')}><ArrowLeft size={17}/> Voltar</button><section className="page-heading"><span className="eyebrow">{workout.name}</span><h1>Qual prescrição você vai executar?</h1></section><div className="prescription-choice-grid">{prescriptions.map(p=><button className="panel" key={p.id} onClick={()=>setPrescriptionId(p.id)}><Dumbbell size={25}/><strong>{p.name}</strong><span>{p.exercises?.length||0} exercícios · {p.estimatedMinutes||0} min</span></button>)}</div></div>
  if(loading)return <div className="workout-story-loading"><Dumbbell size={34}/><h2>Preparando seu treino...</h2></div>
  if(error&&!session)return <div className="page-stack"><button className="back-link" onClick={()=>setPage('home')}><ArrowLeft size={17}/> Voltar</button><div className="app-error-banner">{error}</div></div>

  return <div className="workout-story" onTouchStart={e=>{if(e.target.closest('.story-exercise-media'))return;setTouchStart(e.touches[0].clientX)}} onTouchEnd={onTouchEnd}>
    <header className="workout-story-top">
      <div className="story-progress-bars">{steps.map((item,index)=><button key={item.key} aria-label={`Ir para série ${index+1}`} onClick={()=>goToStep(index)} className={saved[item.key]?'done':index===currentStep&&!showSummary?'active':''}><i/></button>)}</div>
      <div className="story-toolbar">
        <button className="story-back" onClick={()=>setPage('home')}><ChevronLeft size={21}/><span>{workout.name}</span></button>
        <div className="story-toolbar-actions"><span>{percent}%</span><button onClick={pauseWorkout}><Pause size={17}/> Pausar</button></div>
      </div>
    </header>

    {error&&<div className="story-error">{error}</div>}

    {workoutPaused&&<div className="story-pause-overlay" role="dialog" aria-modal="true" aria-label="Treino pausado">
      <div className="story-pause-card">
        <div className="story-pause-icon"><Pause size={30}/></div>
        <span className="eyebrow">Treino pausado</span>
        <h2>Fica por aqui.</h2>
        <p>Nada avança enquanto estiver pausado. Sua série, o descanso e todo o progresso permanecem exatamente como estão.</p>
        <div className="story-pause-context">
          <span>{restMode?'Descanso atual':'Etapa atual'}</span>
          <strong>{restMode?timerText:(activeExercise?(activeExercise.name+' · série '+(step?.setNumber||1)):'Treino')}</strong>
        </div>
        <button className="story-primary story-resume-btn" onClick={resumeWorkout}><Play size={19}/> Retomar treino</button>
      </div>
    </div>}

    {showSummary?<main className="story-summary">
      <div className="story-summary-icon"><Trophy size={35}/></div>
      <span className="eyebrow">Prescrição concluída</span>
      <h1>Mandou bem.</h1>
      <p>Você concluiu {savedCount} de {totalSets} séries. Revise se quiser ou finalize para salvar no histórico.</p>
      <div className="story-summary-stats"><div><strong>{exercises.length}</strong><span>exercícios</span></div><div><strong>{totalSets}</strong><span>séries</span></div><div><strong>{percent}%</strong><span>progresso</span></div></div>
      <label className="story-final-note"><span>Observação final <small>opcional</small></span><textarea value={finalNotes} onChange={e=>setFinalNotes(e.target.value)} placeholder="Algo que seu treinador precisa saber?"/></label>
      <div className="story-summary-actions"><button className="secondary-btn" onClick={()=>goToStep(Math.max(0,steps.length-1))}><RotateCcw size={17}/> Revisar</button><button className="story-primary" disabled={!allSaved||busy==='finish'} onClick={finish}>{busy==='finish'?'Salvando...':'Finalizar treino'} <Trophy size={18}/></button></div>
    </main>:restMode?<main className="story-rest">
      <div className="story-rest-pulse"><TimerReset size={30}/></div>
      <span className="eyebrow">Descanso</span>
      <div className="story-rest-time">{timerText}</div>
      <p>Respira. A próxima etapa entra automaticamente quando o tempo acabar.</p>
      {nextStepData&&<div className="story-next-preview"><span>Próximo</span><strong>{nextStepData.exercise.name}</strong><small>Série {nextStepData.setNumber} de {nextStepData.exercise.sets}</small></div>}
      <div className="story-rest-adjust"><button onClick={()=>setTimerSeconds(v=>Math.max(0,v-15))}>-15s</button><button className="story-rest-play" onClick={()=>setTimerRunning(v=>!v)}>{timerRunning?<><Pause size={18}/> Pausar</>:<><Play size={18}/> Continuar</>}</button><button onClick={()=>setTimerSeconds(v=>v+15)}>+15s</button></div>
      <button className="story-skip-rest" onClick={()=>{setRestMode(false);setTimerRunning(false);nextStep()}}>Pular descanso <SkipForward size={16}/></button>
    </main>:step?<main className="story-stage">
      <section className="story-exercise-media">
        {videoLoading?<div className="story-video-placeholder"><Video size={30}/><span>Carregando vídeo...</span></div>:videoSrc?<VideoPlayer src={videoSrc} title={activeExercise.name} videoRef={videoRef} autoPlay loop className="story-video-player"/>:<div className="story-video-placeholder"><Dumbbell size={34}/><strong>{activeExercise.name}</strong><span>Sem vídeo cadastrado para este exercício.</span></div>}
        <div className="story-media-overlay"><span>Exercício {step.exerciseIndex+1} de {exercises.length}</span>{activeExercise.notes&&<p>{activeExercise.notes}</p>}</div>
      </section>

      <section className="story-exercise-body">
        <div className="story-exercise-title"><div><span className="eyebrow">Série {step.setNumber} de {currentExerciseSetCount}</span><h1>{activeExercise.name}</h1></div>{saved[step.key]&&<span className="story-saved"><Check size={16}/> Salva</span>}</div>
        <p className="story-prescription-line">{activeExercise.reps} reps prescritas · {activeExercise.restSeconds||0}s de descanso</p>

        <div className="story-input-grid">
          <label><span>Carga <small>kg</small></span><input inputMode="decimal" type="number" step="0.5" value={drafts[step.key]?.weight??''} onChange={e=>updateDraft(step.key,'weight',e.target.value)}/></label>
          <label><span>Repetições</span><input inputMode="numeric" type="number" value={drafts[step.key]?.reps??''} onChange={e=>updateDraft(step.key,'reps',e.target.value)}/></label>
        </div>

        <button className="story-note-toggle" onClick={()=>setShowNote(v=>!v)}>{showNote?'Ocultar observação':'Adicionar observação'} <ChevronDown size={16} className={showNote?'rotate':''}/></button>
        {showNote&&<textarea className="story-set-note" value={drafts[step.key]?.notes??''} onChange={e=>updateDraft(step.key,'notes',e.target.value)} placeholder="Dor, dificuldade, ajuste de execução..."/>}

        <button className="story-primary story-complete-set" disabled={busy===step.key} onClick={completeSet}>{busy===step.key?'Salvando...':saved[step.key]?'Salvar alterações':'Concluir série'} <Check size={19}/></button>
        <div className="story-navigation"><button disabled={currentStep===0} onClick={previousStep}><ChevronLeft size={18}/> Anterior</button><span>{currentStep+1}/{totalSets}</span><button disabled={currentStep>=steps.length-1} onClick={nextStep}>Pular <SkipForward size={17}/></button></div>
      </section>
    </main>:<main className="story-summary"><h2>Nenhuma série encontrada.</h2></main>}
  </div>
}
function StudentHistory({ backend }) {
  const sessions=backend.progress?.sessions || []
  const workouts=backend.workouts || []
  const trainerByWorkout=new Map(workouts.map(w=>[w.id,{name:w.trainerName,avatar:w.trainerAvatarUrl}]))
  return <div className="page-stack"><section className="page-heading"><span className="eyebrow">Histórico</span><h1>Seus treinos anteriores</h1><p>Todas as sessões concluídas no Atlas.</p></section>
    <section className="panel no-pad"><div className="history-list">{sessions.length?[...sessions].reverse().map(item=>{const trainer=trainerByWorkout.get(item.workoutId)||{};return <div className="history-row" key={item.id}><div className="history-date">{new Date(item.completedAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'}).toUpperCase()}</div><div className="history-main"><strong>{item.workoutName}</strong><small><Avatar initials={initialsOf(trainer.name)} size="xs" src={trainer.avatar}/>{trainer.name||'Treinador'} · volume {Math.round(Number(item.volume||0)).toLocaleString('pt-BR')}</small>{item.notes&&<span className="history-note">{item.notes}</span>}</div><Badge tone="green">Realizado</Badge></div>}):<div className="empty-state">Nenhum treino concluído ainda.</div>}</div></section>
  </div>
}

function StudentProgress({ backend }) {
  const progress=backend.progress || {summary:{completedWorkouts:0,workoutsLast30Days:0,totalVolume:0,maxWeight:0},sessions:[],exercises:[]}
  const summary=progress.summary || {}
  const sessions=progress.sessions || []
  const maxVolume=Math.max(1,...sessions.map(s=>Number(s.volume||0)))
  return <div className="page-stack"><section className="page-heading"><span className="eyebrow">Evolução</span><h1>Seu progresso em números</h1><p>Carga máxima, volume e frequência calculados a partir das séries registradas.</p></section>
    <div className="stats-grid">
      <StatCard icon={Trophy} label="Treinos concluídos" value={summary.completedWorkouts||0} detail="total"/>
      <StatCard icon={CalendarDays} label="Últimos 30 dias" value={summary.workoutsLast30Days||0} detail="treinos"/>
      <StatCard icon={Dumbbell} label="Carga máxima" value={`${Number(summary.maxWeight||0).toFixed(1)} kg`} detail="maior série registrada"/>
      <StatCard icon={Activity} label="Volume total" value={Math.round(Number(summary.totalVolume||0)).toLocaleString('pt-BR')} detail="kg × repetições"/>
    </div>
    <section className="panel"><div className="panel-head"><div><h3>Volume por treino</h3><p>Volume real de cada sessão concluída.</p></div><LineChart size={20}/></div>{sessions.length?<div className="progress-bars">{sessions.slice(-12).map(s=><div className="progress-bar-row" key={s.id}><span>{new Date(s.completedAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})}</span><div><i style={{width:`${Math.max(4,Number(s.volume||0)/maxVolume*100)}%`}}></i></div><strong>{Math.round(Number(s.volume||0)).toLocaleString('pt-BR')}</strong></div>)}</div>:<div className="empty-state compact-empty">Conclua treinos e registre séries para gerar o gráfico.</div>}</section>
    <section className="panel"><div className="panel-head"><div><h3>Melhores cargas por exercício</h3><p>Baseado nas séries concluídas.</p></div><Dumbbell size={20}/></div>{progress.exercises?.length?<div className="progress-exercise-list">{progress.exercises.map(ex=><div key={ex.name}><strong>{ex.name}</strong><span>{Number(ex.maxWeight||0).toFixed(1)} kg</span><small>{ex.sessions} treino(s) · volume {Math.round(Number(ex.volume||0)).toLocaleString('pt-BR')}</small></div>)}</div>:<div className="empty-state compact-empty">Ainda não há dados de carga.</div>}</section>
  </div>
}

function Messages({ trainer = false, token }) {
  const [contacts,setContacts]=useState([])
  const [contactsLoading,setContactsLoading]=useState(true)
  const conversationRequest=useRef(0)
  const [selectedId,setSelectedId]=useState('')
  const [conversation,setConversation]=useState(null)
  const [draft,setDraft]=useState('')
  const [busy,setBusy]=useState('')
  const setError=useActionError()

  const loadContacts=async()=>{
    try{
      const data=await apiRequest('/messages/contacts',{token})
      setContacts(data)
      if(selectedId && !data.some(c=>c.id===selectedId)){setSelectedId('');setConversation(null)}
    }catch(e){setError(e.message)}
  }
  useEffect(()=>{
    setContactsLoading(true)
    loadContacts().finally(()=>setContactsLoading(false))
  },[token])

  const openContact=async(id)=>{
    const request=++conversationRequest.current
    setSelectedId(id);setConversation(null);setBusy('conversation');setError('')
    try{
      const data=await apiRequest(`/messages/${id}`,{token})
      if(request===conversationRequest.current){setConversation(data);await loadContacts()}
    }catch(e){
      if(request===conversationRequest.current)setError(e.message)
    }finally{
      if(request===conversationRequest.current)setBusy('')
    }
  }

  const sendMessage=async()=>{
    if(!selectedId||!draft.trim()||busy)return
    setBusy('send');setError('')
    try{
      await apiRequest(`/messages/${selectedId}`,{token,method:'POST',body:{body:draft.trim()}})
      setDraft('')
      setConversation(await apiRequest(`/messages/${selectedId}`,{token}))
      await loadContacts()
    }catch(e){setError(e.message)}finally{setBusy('')}
  }

  const activeContact=contacts.find(c=>c.id===selectedId)||null
  const activeContactName=activeContact?.name||(conversation?.contact?.trainerId===selectedId?conversation?.contact?.trainerName:conversation?.contact?.studentName)||''

  return <div className="page-stack chat-page"><section className="page-heading"><span className="eyebrow">Mensagens</span><h1>{trainer?'Converse com seus alunos':'Fale com seus treinadores'}</h1><p>Conversas persistidas no Atlas.</p></section>
    <div className="real-chat-layout">
      <section className="panel chat-contact-panel"><h3>Conversas</h3>{contactsLoading?<LoadingStatus variant="list">Carregando conversas…</LoadingStatus>:contacts.length?<div className="chat-contact-list">{contacts.map(c=><button key={c.id} className={selectedId===c.id?'active':''} disabled={busy==='send'} onClick={()=>openContact(c.id)}><Avatar initials={initialsOf(c.name)} size="sm" src={c.avatarUrl}/><div><strong>{c.name}</strong><small>{c.lastMessage||c.email}</small></div>{c.unreadCount>0&&<span className="chat-unread">{c.unreadCount}</span>}</button>)}</div>:<div className="empty-state compact-empty">Nenhum contato vinculado.</div>}</section>
      <section className="panel conversation-panel">{selectedId?<>{busy==='conversation'&&!conversation?<LoadingStatus variant="conversation">Carregando conversa…</LoadingStatus>:conversation?<><div className="conversation-head"><Avatar initials={initialsOf(activeContactName)} size="sm" src={activeContact?.avatarUrl}/><div><strong>{activeContactName}</strong>{activeContact?.email&&<small>{activeContact.email}</small>}</div></div><div className="conversation-messages">{conversation.messages.length?conversation.messages.map(m=><div key={m.id} className={`chat-bubble ${m.senderId===selectedId?'received':'sent'}`}><span>{m.body}</span><small>{new Date(m.createdAt).toLocaleString('pt-BR')}</small></div>):<div className="empty-state compact-empty">Envie a primeira mensagem.</div>}</div><div className="message-composer"><input value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey)sendMessage()}} placeholder="Escreva uma mensagem"/><button className="send-btn" disabled={!draft.trim()||busy==='send'} aria-label={busy==='send'?'Enviando mensagem':'Enviar mensagem'} onClick={sendMessage}>{busy==='send'?<span className="loading-spinner" aria-hidden="true"/>:<Send size={18}/>}</button></div></>:null}</>:<div className="empty-state"><MessageCircle size={34}/><h3>Selecione uma conversa</h3><p>Escolha um aluno ou treinador ao lado.</p></div>}</section>
    </div>
  </div>
}


function AccountPage({ user, token, onUserChange, onLogout, darkMode, onToggleTheme }) {
  const [name,setName]=useState(user?.name||'')
  const [image,setImage]=useState('')
  const [trainerPublic,setTrainerPublic]=useState(Boolean(user?.trainerPublic))
  const [busy,setBusy]=useState(false)
  const setError=useActionError()
  const feedback=useFeedback()
  const hasTrainer=(user?.profiles||[]).includes('trainer')
  const trimmedName=name.trim()
  const hasChanges=trimmedName!==(user?.name||'').trim()||Boolean(image)||(hasTrainer&&trainerPublic!==Boolean(user?.trainerPublic))
  const canSave=Boolean(trimmedName)&&hasChanges&&!busy

  useEffect(()=>{setName(user?.name||'');setTrainerPublic(Boolean(user?.trainerPublic));setImage('')},[user?.id,user?.name,user?.trainerPublic])

  const chooseAvatar=async file=>{
    if(!file)return
    if(!file.type.startsWith('image/')){setError('Selecione uma imagem.');return}
    if(file.size>1024*1024){setError('A foto deve ter no máximo 1 MB.');return}
    try{setImage(await fileToDataUrl(file));setError('')}catch(e){setError(e.message)}
  }

  const save=async()=>{
    if(!canSave)return
    setBusy(true);setError('')
    try{
      const data=await apiRequest('/me',{token,method:'PATCH',body:{
        name:trimmedName,
        ...(image?{avatarUrl:image}:{}),
        ...(hasTrainer?{trainerPublic}:{})
      }})
      onUserChange(data.user)
      setImage('')
      feedback.success('Conta atualizada','Suas alterações foram salvas.',{key:'account-saved'})
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }

  const saveButton=<button type="button" className="primary-btn profile-save-btn" disabled={!canSave} onClick={save}><Check size={16}/> {busy?'Salvando...':'Salvar alterações'}</button>

  return <div className="page-stack account-page">
    <section className="page-heading"><span className="eyebrow">Conta</span><h1>Ajustes</h1><p>Gerencie seus dados, visibilidade e acesso ao Atlas.</p></section>
    <button type="button" role="switch" aria-checked={darkMode} className="panel theme-setting" onClick={onToggleTheme}><strong>Modo escuro</strong><span className="theme-switch" aria-hidden="true" /></button>
    <div className={hasTrainer?'profile-page-grid':'profile-page-grid single'}>
      <section className="panel profile-main-card">
        <div className="profile-page-photo"><Avatar initials={initialsOf(name)} size="lg" src={image||user?.avatarUrl}/><label className="secondary-btn compact"><Upload size={16}/> Alterar foto<input type="file" accept="image/*" onChange={e=>chooseAvatar(e.target.files?.[0])}/></label></div>
        <div className="form-grid"><label className="span-2"><span>Nome</span><input value={name} onChange={e=>setName(e.target.value)} /></label><label className="span-2"><span>E-mail</span><input value={user?.email||''} disabled /></label></div>
        {!hasTrainer&&<div className="profile-save-footer">{saveButton}</div>}
      </section>
      {hasTrainer&&<section className="panel visibility-card"><div className="panel-head"><div><h3>Visibilidade como treinador</h3><p>Escolha como novos alunos podem encontrar você.</p></div>{trainerPublic?<UsersRound size={20}/>:<Lock size={20}/>}</div>
        <button type="button" className={trainerPublic?'visibility-option active':'visibility-option'} onClick={()=>setTrainerPublic(true)}><UsersRound size={19}/><div><strong>Público</strong><span>Seu perfil aparece para alunos no Atlas e eles podem enviar uma solicitação de vínculo.</span></div>{trainerPublic&&<Check size={18}/>}</button>
        <button type="button" className={!trainerPublic?'visibility-option active':'visibility-option'} onClick={()=>setTrainerPublic(false)}><Lock size={19}/><div><strong>Privado</strong><span>Novos alunos entram somente pelo seu link de convite.</span></div>{!trainerPublic&&<Check size={18}/>}</button>
      </section>}
    </div>
    {hasTrainer&&<div className="profile-save-row">{saveButton}</div>}
    <section className="panel account-session-card">
      <div><h3>Sessão</h3><p>Encerre seu acesso neste dispositivo.</p></div>
      <button className="danger-outline-btn account-logout-btn" onClick={onLogout}><LogOut size={17}/> Sair da conta</button>
    </section>
  </div>
}

function PublicTrainers({ setPage, token, backend, refreshBackend, initialTab = '' }) {
  const [tab,setTab]=useState(initialTab||'mine')
  const [tabInitialized,setTabInitialized]=useState(Boolean(initialTab))
  const [query,setQuery]=useState('')
  const [busy,setBusy]=useState('')
  const [loading,setLoading]=useState(true)
  const setError=useActionError()
  const [linkedTrainers,setLinkedTrainers]=useState([])
  const [trainers,setTrainers]=useState(backend.publicTrainers||[])
  const [requestTrainer,setRequestTrainer]=useState(null)
  const [requestMessage,setRequestMessage]=useState('')
  const [profileTrainer,setProfileTrainer]=useState(null)
  const [profileData,setProfileData]=useState(null)
  const [profileLoading,setProfileLoading]=useState(false)
  const [reviewRating,setReviewRating]=useState(0)
  const [reviewComment,setReviewComment]=useState('')
  const feedback=useFeedback()
  const q=query.trim().toLowerCase()
  const activeList=tab==='mine'?linkedTrainers:trainers
  const filtered=activeList.filter(t=>!q||(t.name+' '+t.email).toLowerCase().includes(q))

  const loadTrainers=async()=>{
    setLoading(true);setError('')
    try{
      const [linkedList,publicList]=await Promise.all([
        apiRequest('/trainers/linked',{token}),
        apiRequest('/trainers/public',{token})
      ])
      setLinkedTrainers(linkedList)
      setTrainers(publicList)
      if(!tabInitialized){
        setTab(linkedList.length?'mine':'discover')
        setTabInitialized(true)
      }
    }
    catch(e){setError(e.message)}
    finally{setLoading(false)}
  }

  useEffect(()=>{loadTrainers()},[token])

  const openRequest=trainer=>{
    setRequestTrainer(trainer)
    setRequestMessage('')
    setError('')
  }

  const sendRequest=async()=>{
    if(!requestTrainer)return
    setBusy(requestTrainer.id);setError('')
    try{
      const trainerName=requestTrainer.name
      const trainerId=requestTrainer.id
      await apiRequest(`/trainers/${trainerId}/request`,{
        token,method:'POST',body:{message:requestMessage.trim()}
      })
      setRequestTrainer(null)
      setRequestMessage('')
      await Promise.all([refreshBackend(),loadTrainers()])
      feedback.success('Solicitação enviada',`Agora ${trainerName} precisa aceitar o vínculo.`,{key:`trainer-request:${trainerId}`})
    }catch(e){setError(e.message)}finally{setBusy('')}
  }

  const openProfile=async trainer=>{
    setProfileTrainer(trainer);setProfileData(null);setProfileLoading(true);setError('')
    try{
      const data=await apiRequest(`/trainers/${trainer.id}/public-profile`,{token})
      setProfileData(data)
      setReviewRating(Number(data.myReview?.rating||0))
      setReviewComment(data.myReview?.comment||'')
    }catch(e){setError(e.message);setProfileTrainer(null)}
    finally{setProfileLoading(false)}
  }

  const saveReview=async()=>{
    if(!profileTrainer||!reviewRating)return
    setBusy('review');setError('')
    try{
      await apiRequest(`/trainers/${profileTrainer.id}/review`,{token,method:'PUT',body:{rating:reviewRating,comment:reviewComment}})
      const data=await apiRequest(`/trainers/${profileTrainer.id}/public-profile`,{token})
      setProfileData(data)
      setReviewRating(Number(data.myReview?.rating||0))
      setReviewComment(data.myReview?.comment||'')
      await loadTrainers()
      feedback.success('Avaliação salva','Sua nota agora faz parte da média pública do professor.',{key:'trainer-review-saved'})
    }catch(e){setError(e.message)}finally{setBusy('')}
  }

  return <div className="page-stack">
    <section className="page-heading">
      <span className="eyebrow">{tab==='mine'?'Acompanhamento':'Descobrir'}</span>
      <h1>Professores</h1>
      <p>{tab==='mine'?'Acompanhe seus treinadores vinculados, veja perfis, avalie e mande mensagem.':'Compare avaliações, conheça os perfis públicos e envie uma solicitação de vínculo.'}</p>
    </section>

    <div className="workouts-switch" role="tablist" aria-label="Seções de professores">
      <button type="button" role="tab" aria-selected={tab==='mine'} className={tab==='mine'?'active':''} onClick={()=>setTab('mine')}>
        <span>Meus professores</span><em>{linkedTrainers.length}</em>
      </button>
      <button type="button" role="tab" aria-selected={tab==='discover'} className={tab==='discover'?'active':''} onClick={()=>setTab('discover')}>
        <span>Descobrir</span><em>{trainers.length}</em>
      </button>
    </div>

    <div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={tab==='mine'?'Buscar nos meus professores':'Buscar professor público'}/>{query&&<button type="button" className="search-clear-btn" aria-label="Limpar busca" onClick={()=>setQuery('')}><X size={15}/></button>}</div>
    {loading?<LoadingStatus variant="list" className="panel">Carregando professores…</LoadingStatus>:filtered.length?<div className="trainer-directory">{filtered.map(t=>{
      const pending=t.requestStatus==='pending'
      return <article className="panel trainer-public-card" key={t.id}>
        <button type="button" className="trainer-public-main" onClick={()=>openProfile(t)}>
          <Avatar initials={initialsOf(t.name)} size="lg" src={t.avatarUrl}/>
          <div>
            <h3>{t.name}</h3>
            <p>{t.email}</p>
            <RatingSummary average={t.ratingAverage} count={t.ratingCount} compact/>
            <div className="trainer-badges-row">
              <Badge tone={t.linked?'green':'light'}>{t.linked?'Vinculado':pending?'Solicitação pendente':'Perfil público'}</Badge>
              {tab==='mine'&&typeof t.workoutCount==='number'&&<Badge tone="light">{t.workoutCount} {t.workoutCount===1?'treino':'treinos'}</Badge>}
            </div>
          </div>
        </button>
        <div className="trainer-public-actions">
          <button type="button" className="text-btn" onClick={()=>openProfile(t)}>Ver perfil</button>
          {tab==='mine'
            ? <button type="button" className="secondary-btn" onClick={()=>setPage?.('messages')}><MessageCircle size={15}/> Mensagem</button>
            : <button type="button" className={t.linked||pending?'secondary-btn':'primary-btn'} disabled={t.linked||pending||busy===t.id} onClick={()=>openRequest(t)}>{t.linked?<><Check size={16}/> Vinculado</>:pending?<><Clock3 size={16}/> Aguardando</>:<><UserPlus size={16}/> Solicitar vínculo</>}</button>}
        </div>
      </article>
    })}</div>:<section className="panel workouts-empty">
      <span className="workouts-empty-icon" aria-hidden="true"><UsersRound size={24}/></span>
      <h3>{tab==='mine'?(linkedTrainers.length?'Nenhum professor encontrado':'Você ainda não tem professor vinculado'):'Nenhum professor encontrado'}</h3>
      <p>{tab==='mine'?(linkedTrainers.length?'Tente outro nome na busca.':'Aceite o link de convite de um treinador ou solicite vínculo em Descobrir.'):'Você ainda pode entrar por um link de convite de um treinador privado.'}</p>
      {tab==='mine'&&!linkedTrainers.length&&<button type="button" className="primary-btn" onClick={()=>setTab('discover')}>Explorar professores</button>}
    </section>}

    {requestTrainer&&<div className="modal-backdrop" onClick={()=>busy!==requestTrainer.id&&setRequestTrainer(null)}><div className="standard-modal trainer-request-modal" onClick={e=>e.stopPropagation()}>
      <button className="modal-close" disabled={busy===requestTrainer.id} onClick={()=>setRequestTrainer(null)}><X size={18}/></button>
      <Avatar initials={initialsOf(requestTrainer.name)} size="lg" src={requestTrainer.avatarUrl}/>
      <h2>Solicitar vínculo com {requestTrainer.name}</h2>
      <p>O professor receberá sua solicitação e poderá aceitar ou recusar. O vínculo só será criado depois do aceite.</p>
      <label className="field-label">Mensagem opcional</label>
      <textarea maxLength={600} value={requestMessage} onChange={e=>setRequestMessage(e.target.value)} placeholder="Ex.: Olá! Gostaria de treinar com você para melhorar minha força e condicionamento."/>
      <small className="helper-text request-char-count">{requestMessage.length}/600</small>
      <button className="primary-btn full" disabled={busy===requestTrainer.id} onClick={sendRequest}>{busy===requestTrainer.id?'Enviando...':'Enviar solicitação'} <Send size={17}/></button>
    </div></div>}

    {profileTrainer&&<div className="modal-backdrop" onClick={()=>busy!=='review'&&setProfileTrainer(null)}><div className="trainer-profile-modal" onClick={e=>e.stopPropagation()}>
      <button className="modal-close" disabled={busy==='review'} onClick={()=>setProfileTrainer(null)}><X size={18}/></button>
      {profileLoading?<LoadingStatus variant="list">Carregando perfil…</LoadingStatus>:profileData&&<>
        <section className="trainer-profile-hero"><Avatar initials={initialsOf(profileData.trainer.name)} size="lg" src={profileData.trainer.avatarUrl}/><div><span className="eyebrow">{profileData.trainer.trainerPublic?'Perfil público':'Seu professor'}</span><h2>{profileData.trainer.name}</h2><p>{profileData.trainer.email}</p><RatingSummary average={profileData.trainer.ratingAverage} count={profileData.trainer.ratingCount}/></div></section>
        <section className="trainer-review-section"><div className="panel-head"><div><h3>Avaliações dos alunos</h3><p>Notas de alunos que já concluíram sessões com este professor.</p></div></div>
          {profileData.reviews.length?<div className="public-review-list">{profileData.reviews.map(review=><article key={review.id}><div className="public-review-head"><Avatar initials={initialsOf(review.studentName)} size="sm" src={review.studentAvatarUrl}/><div><strong>{review.studentName}</strong><div className="review-stars">{[1,2,3,4,5].map(star=><Star key={star} size={13} fill={star<=review.rating?'currentColor':'none'}/>)}</div></div><small>{new Date(review.updatedAt||review.createdAt).toLocaleDateString('pt-BR')}</small></div>{review.comment&&<p>{review.comment}</p>}</article>)}</div>:<div className="empty-state compact-empty">Este professor ainda não recebeu avaliações.</div>}
        </section>
        {profileData.eligibleToReview?<section className="trainer-own-review"><h3>{profileData.myReview?'Editar sua avaliação':'Avaliar professor'}</h3><p>Sua avaliação aparece na média pública.</p><RatingInput value={reviewRating} onChange={setReviewRating} disabled={busy==='review'}/><textarea maxLength={1000} value={reviewComment} onChange={e=>setReviewComment(e.target.value)} placeholder="Comentário opcional sobre o acompanhamento"/><div className="review-form-footer"><small>{reviewComment.length}/1000</small><button className="primary-btn" disabled={!reviewRating||busy==='review'} onClick={saveReview}>{busy==='review'?'Salvando...':profileData.myReview?'Atualizar avaliação':'Publicar avaliação'} <Star size={16}/></button></div></section>:<div className="review-eligibility-note"><Lock size={16}/><span>Você poderá avaliar este professor depois de concluir pelo menos uma sessão prescrita por ele.</span></div>}
      </>}
    </div></div>}
  </div>
}


function TrainerReviews({ token }) {
  const [data,setData]=useState({summary:{ratingAverage:0,ratingCount:0,distribution:{}},reviews:[]})
  const [filter,setFilter]=useState('all')
  const [loading,setLoading]=useState(true)
  const setError=useActionError()

  const load=async()=>{
    setLoading(true);setError('')
    try{setData(await apiRequest('/trainer/reviews',{token}))}
    catch(e){setError(e.message)}
    finally{setLoading(false)}
  }

  useEffect(()=>{load()},[token])

  const summary=data.summary||{ratingAverage:0,ratingCount:0,distribution:{}}
  const reviews=data.reviews||[]
  const visible=filter==='all'?reviews:reviews.filter(review=>String(review.rating)===filter)
  const maxCount=Math.max(1,...[1,2,3,4,5].map(star=>Number(summary.distribution?.[star]||0)))

  return <div className="page-stack trainer-reviews-page">
    <section className="page-heading"><span className="eyebrow">Reputação</span><h1>Avaliações recebidas</h1><p>Acompanhe a percepção dos alunos que já concluíram sessões com você.</p></section>

    {loading?<LoadingStatus variant="list" className="panel">Carregando avaliações…</LoadingStatus>:<>
      <div className="trainer-review-summary-grid">
        <section className="panel trainer-rating-overview">
          <span className="eyebrow">Nota geral</span>
          <div className="trainer-rating-score">{summary.ratingCount?Number(summary.ratingAverage||0).toFixed(1):'—'}</div>
          <div className="trainer-rating-stars" aria-label={summary.ratingCount?`Nota média ${Number(summary.ratingAverage||0).toFixed(1)} de 5`:'Sem avaliações'}>
            {[1,2,3,4,5].map(star=><Star key={star} size={22} fill={star<=Math.round(Number(summary.ratingAverage||0))?'currentColor':'none'}/>)}
          </div>
          <strong>{summary.ratingCount||0} avaliação{summary.ratingCount===1?'':'ões'}</strong>
        </section>

        <section className="panel trainer-rating-distribution">
          <div className="panel-head"><div><h3>Distribuição das notas</h3><p>Quantidade de avaliações por estrela.</p></div></div>
          <div className="rating-distribution-list">{[5,4,3,2,1].map(star=>{
            const count=Number(summary.distribution?.[star]||0)
            const width=summary.ratingCount?Math.max(count?5:0,count/maxCount*100):0
            return <div className="rating-distribution-row" key={star}><span>{star} <Star size={13} fill="currentColor"/></span><div><i style={{width:`${width}%`}}></i></div><strong>{count}</strong></div>
          })}</div>
        </section>
      </div>

      <section className="panel trainer-reviews-list-panel">
        <div className="panel-head trainer-reviews-head"><div><h3>Comentários dos alunos</h3><p>{visible.length} resultado{visible.length===1?'':'s'} exibido{visible.length===1?'':'s'}.</p></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todas as notas</option>{[5,4,3,2,1].map(star=><option value={String(star)} key={star}>{star} estrela{star===1?'':'s'}</option>)}</select></div>
        {visible.length?<div className="trainer-received-review-list">{visible.map(review=><article className="trainer-received-review" key={review.id}>
          <div className="trainer-received-review-head"><Avatar initials={initialsOf(review.studentName)} size="md" src={review.studentAvatarUrl}/><div><strong>{review.studentName}</strong><small>{review.studentEmail}</small></div><div className="trainer-received-review-meta"><div className="review-stars">{[1,2,3,4,5].map(star=><Star key={star} size={14} fill={star<=review.rating?'currentColor':'none'}/>)}</div><span>{new Date(review.updatedAt||review.createdAt).toLocaleDateString('pt-BR')}</span></div></div>
          {review.comment?<p>{review.comment}</p>:<p className="muted-review-comment">O aluno deixou apenas a nota.</p>}
        </article>)}</div>:<div className="empty-state compact-empty"><Star size={28}/><h3>{reviews.length?'Nenhuma avaliação com essa nota':'Nenhuma avaliação recebida ainda'}</h3><p>{reviews.length?'Escolha outro filtro para visualizar as avaliações.':'Quando um aluno elegível avaliar seu acompanhamento, a avaliação aparecerá aqui.'}</p></div>}
      </section>
    </>}
  </div>
}

function TrainerDashboard({ setPage, user, token, backend, onOpenStudent }) {
  const [period, setPeriod] = useState('Dia')
  const [remindBusy,setRemindBusy]=useState('')
  const setError=useActionError()
  const feedback=useFeedback()
  const studentsData=backend.students || []
  const workouts=backend.workouts || []
  const dashboard=backend.dashboard || {students:[],attention:[]}
  const completed=workouts.filter(w=>w.status==='Realizado' || w.latestSession?.completedAt)
  const inProgress=workouts.filter(w=>w.latestSession && !w.latestSession.completedAt)
  const progressById=new Map((dashboard.students||[]).map(st=>[st.id,st]))
  const now=new Date()
  const periodStart=(()=>{
    const start=new Date(now)
    if(period==='Dia'){start.setHours(0,0,0,0);return start}
    if(period==='Semana'){start.setHours(0,0,0,0);const mondayOffset=(start.getDay()+6)%7;start.setDate(start.getDate()-mondayOffset);return start}
    if(period==='Mês')return new Date(now.getFullYear(),now.getMonth(),1)
    return new Date(now.getFullYear(),0,1)
  })()
  const activities=workouts.filter(w=>{const value=w.latestSession?.completedAt||w.latestSession?.startedAt||w.createdAt;return value&&new Date(value)>=periodStart})
    .sort((a,b)=>new Date(b.latestSession?.completedAt||b.latestSession?.startedAt||b.createdAt)-new Date(a.latestSession?.completedAt||a.latestSession?.startedAt||a.createdAt)).slice(0,6)

  const remind=async(st,event)=>{
    event.stopPropagation();setRemindBusy(st.id);setError('')
    try{
      const result=await apiRequest(`/trainer/students/${st.id}/remind-workout`,{token,method:'POST'})
      if(result.sent)feedback.success('Lembrete enviado',`${st.name} recebeu uma notificação de treino pendente.`,{key:`reminder:${st.id}`})
      else feedback.info('Lembrete já enviado',`O lembrete de hoje para ${st.name} já tinha sido enviado.`,{key:`reminder:${st.id}`})
    }catch(e){setError(e.message)}finally{setRemindBusy('')}
  }

  const firstName = String(user?.name || '').trim().split(/\s+/)[0] || 'treinador'

  return <div className="page-stack home-page"><section className="welcome-row home-header">
    <div><span className="eyebrow">Painel do treinador</span><h1>Olá, {firstName}</h1><p>Acompanhe frequência, volume, carga e prescrições dos seus alunos.</p></div>
    <button type="button" className="primary-btn trainer-home-cta" onClick={()=>setPage('builder')}><Plus size={18}/> Criar treino</button>
  </section>
  <div className="stats-grid trainer-stats-grid">
    <StatCard icon={UsersRound} label="Alunos vinculados" value={studentsData.length} detail="ativos no Atlas"/>
    <StatCard icon={ListChecks} label="Treinos prescritos" value={workouts.length} detail={`${completed.length} realizados`}/>
    <StatCard icon={Activity} label="Em execução" value={inProgress.length} detail="sessões abertas"/>
    <StatCard icon={Bell} label="Precisam de atenção" value={(dashboard.attention||[]).length} detail="sem treino recente ou sem prescrição"/>
  </div>
  <div className="grid-2 dashboard-grid">
    <section className="panel"><div className="panel-head activities-head"><div><h3>Atividades</h3><p>Estado atual das prescrições.</p></div><button className="text-btn" onClick={()=>setPage('workouts')}>Ver treinos</button></div>
      <div className="period-filter">{['Dia','Semana','Mês','Ano'].map(p=><button key={p} className={period===p?'active':''} onClick={()=>setPeriod(p)}>{p}</button>)}</div>
      <div className="activity-list">{activities.length?activities.map(w=><div className="activity-row" key={w.id}><Avatar initials={initialsOf(w.studentName)} size="sm"/><div><strong>{w.studentName || 'Aluno'}</strong><small>{w.name} · {new Date(w.latestSession?.completedAt||w.latestSession?.startedAt||w.createdAt).toLocaleDateString('pt-BR')}</small></div><Badge tone={w.status==='Realizado'?'green':w.status==='Não Realizado'?'gray':'light'}>{w.status}</Badge></div>):<div className="empty-state compact-empty">Nenhuma atividade neste período.</div>}</div>
    </section>
    <section className="panel"><div className="panel-head"><div><h3>Atenção necessária</h3><p>Alunos sem treino recente ou sem prescrição.</p></div><Bell size={19}/></div>
      {(dashboard.attention||[]).length?<div className="attention-list">{dashboard.attention.map(st=><div className="attention-row" key={st.id}><button className="attention-main" onClick={()=>onOpenStudent?.(st.id)}><Avatar initials={initialsOf(st.name)} size="sm" src={st.avatarUrl}/><div><strong>{st.name}</strong><small>{st.workoutCount?st.lastCompletedAt?`Último treino ${new Date(st.lastCompletedAt).toLocaleDateString('pt-BR')}`:'Nenhum treino concluído':'Sem treino prescrito'}</small></div><ChevronRight size={17}/></button>{st.workoutCount>0&&<button className="attention-remind" title="Notificar aluno sobre treino pendente" disabled={remindBusy===st.id} onClick={e=>remind(st,e)}><Bell size={17}/></button>}</div>)}</div>:<div className="empty-state compact-empty">Nenhum alerta de frequência no momento.</div>}
    </section>
  </div>
  <section className="panel"><div className="panel-head"><div><h3>Ranking dos alunos</h3><p>Frequência, volume e melhor carga dos alunos.</p></div><button className="secondary-btn compact" onClick={()=>setPage('students')}>Gerenciar alunos</button></div>
    {studentsData.length?<div className="student-table progress-student-table"><div className="student-table-head"><span>Aluno</span><span>Concluídos</span><span>Volume</span><span>Carga máx.</span><span>Último treino</span><span></span></div>
    {studentsData.map(st=>{const p=progressById.get(st.id)||{};return <button className="student-table-row dashboard-student-row" key={st.id} onClick={()=>onOpenStudent?.(st.id)}><div><Avatar initials={initialsOf(st.name)} size="sm" src={st.avatarUrl}/><strong>{st.name}</strong></div><strong>{p.completedWorkouts||0}</strong><span>{Math.round(Number(p.totalVolume||0)).toLocaleString('pt-BR')}</span><span>{Number(p.maxWeight||0).toFixed(1)} kg</span><span>{p.lastCompletedAt?new Date(p.lastCompletedAt).toLocaleDateString('pt-BR'):'—'}</span><ChevronRight size={18}/></button>})}</div>:<div className="empty-state compact-empty">Nenhum aluno vinculado ainda.</div>}
  </section>
  </div>
}

function Students({ setPage, token, backend, refreshBackend, onOpenStudent, onShareInvite, onCopyInvite }) {
  const [invite, setInvite] = useState(false)
  const [busy,setBusy]=useState(false)
  const [requestBusy,setRequestBusy]=useState('')
  const setError=useActionError()
  const [inviteResult,setInviteResult]=useState(null)
  const [linkRequests,setLinkRequests]=useState([])
  const feedback=useFeedback()
  const linkedStudents=backend.students || []

  const loadRequests=async()=>{
    try{setLinkRequests(await apiRequest('/trainer/link-requests',{token}))}
    catch(e){setError(e.message)}
  }
  useEffect(()=>{loadRequests()},[token])

  const sendInvite=async()=>{
    setBusy(true);setError('')
    try{
      const result=await apiRequest('/invitations',{token,method:'POST'})
      setInviteResult(result)
      await refreshBackend()
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }

  const respondRequest=async(request,decision)=>{
    setRequestBusy(request.id);setError('')
    try{
      await apiRequest(`/trainer/link-requests/${request.id}/${decision}`,{token,method:'POST'})
      await Promise.all([loadRequests(),refreshBackend()])
      if(decision==='accept')feedback.success('Solicitação aceita',`${request.studentName} agora está vinculado a você.`,{key:`request-accepted:${request.id}`})
      else feedback.info('Solicitação recusada',`A solicitação de ${request.studentName} foi encerrada.`,{key:`request-rejected:${request.id}`})
    }catch(e){setError(e.message)}finally{setRequestBusy('')}
  }

  return <div className="page-stack">
    <section className="page-heading action-heading">
      <div><span className="eyebrow">Gestão de alunos</span><h1>Seus alunos</h1><p>Solicitações, convites, disponibilidade e treinos dos seus alunos.</p></div>
      <button className="primary-btn" onClick={()=>setInvite(true)}><Share2 size={18}/> Convidar aluno</button>
    </section>

    {linkRequests.length>0&&<section className="panel link-request-panel">
      <div className="panel-head"><div><h3>Solicitações de vínculo</h3><p>Alunos que encontraram seu perfil público e querem treinar com você.</p></div><Badge tone="light">{linkRequests.length}</Badge></div>
      <div className="link-request-list">{linkRequests.map(request=><article className="link-request-row" key={request.id}>
        <Avatar initials={initialsOf(request.studentName)} size="md" src={request.studentAvatarUrl}/>
        <div className="link-request-copy"><strong>{request.studentName}</strong><small>{request.studentEmail}</small>{request.message&&<p>“{request.message}”</p>}<span>{new Date(request.createdAt).toLocaleString('pt-BR')}</span></div>
        <div className="link-request-actions"><button className="secondary-btn compact" disabled={requestBusy===request.id} onClick={()=>respondRequest(request,'reject')}>Recusar</button><button className="primary-btn compact" disabled={requestBusy===request.id} onClick={()=>respondRequest(request,'accept')}>{requestBusy===request.id?'Processando...':'Aceitar'}</button></div>
      </article>)}</div>
    </section>}

    <div className="toolbar"><div className="search-box"><Search size={18}/><input placeholder="Buscar aluno"/></div><button className="filter">Todos <ChevronDown size={15}/></button></div>

    {linkedStudents.length ? <div className="student-card-grid">{linkedStudents.map((st)=><article className="student-card clickable" key={st.id} onClick={()=>onOpenStudent(st.id)}>
      <div className="student-card-top"><Avatar initials={initialsOf(st.name)} src={st.avatarUrl}/><div><h3>{st.name}</h3><p>{st.email}</p></div><button onClick={e=>e.stopPropagation()}><MoreHorizontal size={19}/></button></div>
      <div className="student-kpis">
        <div><span>Disponibilidade</span><strong>{st.availability?.length || 0} dias</strong></div>
        <div><span>Treinos</span><strong>{st.workoutCount || 0}</strong></div>
        <div><span>Status</span><strong>Vinculado</strong></div>
      </div>
      <div className="routine-days mini-routine">{['D','S','T','Q','Q','S','S'].map((d,i)=><span key={i} className={st.availability?.includes(i)?'active':''}>{d}</span>)}</div>
      <div className="student-actions"><button onClick={(e)=>{e.stopPropagation();onOpenStudent(st.id)}}>Abrir perfil</button><button onClick={(e)=>{e.stopPropagation();setPage('builder')}}>Criar treino <ChevronRight size={15}/></button></div>
    </article>)}</div> : <section className="panel empty-state">
      <UsersRound size={30}/><h3>Nenhum aluno vinculado ainda</h3><p>Compartilhe um convite ou aceite uma solicitação enviada pelo seu perfil público.</p>
    </section>}

    {invite && <div className="modal-backdrop" onClick={()=>setInvite(false)}><div className="standard-modal invite-modal" onClick={e=>e.stopPropagation()}>
      <button className="modal-close" onClick={()=>setInvite(false)}><X size={18}/></button>
      <div className="modal-icon"><Share2 size={23}/></div><h2>Convidar novo aluno</h2>
      {!inviteResult ? <>
        <p>Gere um link e compartilhe com quem você quiser convidar. O aluno cria uma conta ou entra no Atlas depois de abrir o link.</p>
        <div className="generic-invite-preview"><Share2 size={22}/><div><strong>Convite sem e-mail</strong><span>Qualquer pessoa com o link poderá aceitá-lo uma única vez.</span></div></div>
        <button className="primary-btn full" disabled={busy} onClick={sendInvite}>{busy?'Gerando link...':'Gerar link de convite'} <Share2 size={17}/></button>
      </> : <>
        <div className="invite-link-success"><Check size={20}/><div><strong>Convite pronto</strong><span>Compartilhe o link com o aluno. Ele poderá criar uma conta ou entrar em uma já existente.</span></div></div>
        <label className="field-label">Link de convite</label>
        <div className="copy-link official-invite-link"><span>{inviteResult.inviteUrl}</span><button onClick={async()=>{try{await (onCopyInvite ? onCopyInvite(inviteResult.inviteUrl) : navigator.clipboard.writeText(inviteResult.inviteUrl));feedback.success('Link copiado','O convite está na área de transferência.',{key:'invite-copied'})}catch{feedback.error('Não foi possível copiar','Copie o link manualmente.',{key:'invite-copy-error'})}}}>Copiar</button></div>
        <div className="invite-link-actions">
          <button className="primary-btn full" onClick={async()=>{
            if(onShareInvite){
              try{await onShareInvite(inviteResult.inviteUrl)}catch{}
            }else if(navigator.share){
              try{await navigator.share({title:'Convite Atlas',text:'Você foi convidado para treinar pelo Atlas.',url:inviteResult.inviteUrl})}catch{}
            }else{
              try{await (onCopyInvite ? onCopyInvite(inviteResult.inviteUrl) : navigator.clipboard.writeText(inviteResult.inviteUrl));feedback.success('Link copiado','O convite está na área de transferência.',{key:'invite-copied'})}catch{feedback.error('Não foi possível copiar','Copie o link manualmente.',{key:'invite-copy-error'})}
            }
          }}><Share2 size={17}/> Compartilhar convite</button>
          <button className="secondary-btn full" onClick={()=>setInviteResult(null)}>Gerar outro convite</button>
        </div>
        <small className="helper-text">O link expira em {inviteResult.expiresInDays || 7} dias.</small>
      </>}
    </div></div>}
  </div>
}

function StudentDetail({ setPage, backend, studentId, token, refreshBackend }) {
  const [tab,setTab]=useState('workouts')
  const [progress,setProgress]=useState(null)
  const [busy,setBusy]=useState('')
  const setError=useActionError()
  const [copyWorkout,setCopyWorkout]=useState(null)
  const [copyStudentId,setCopyStudentId]=useState('')
  const [copyDays,setCopyDays]=useState([])
  const [unlinkOpen,setUnlinkOpen]=useState(false)
  const feedback=useFeedback()
  const student=(backend.students || []).find(st=>st.id===studentId)
  if(!student) return <div className="page-stack"><button className="back-link" onClick={()=>setPage('students')}><ArrowLeft size={17}/> Voltar aos alunos</button><section className="panel empty-state"><UsersRound size={34}/><h2>Aluno não encontrado</h2><p>Selecione um aluno vinculado na tela anterior.</p></section></div>

  const workouts=(backend.workouts || []).filter(w=>w.studentId===student.id)
  const completed=workouts.filter(w=>w.latestSession?.completedAt)
  const initials=initialsOf(student.name)

  const loadProgress=async()=>{
    if(progress)return
    setBusy('progress');setError('')
    try{setProgress(await apiRequest(`/trainer/students/${student.id}/progress`,{token}))}
    catch(e){setError(e.message)}finally{setBusy('')}
  }
  useEffect(()=>{if(tab==='progress')loadProgress()},[tab,student.id])

  const downloadReport=async()=>{
    setBusy('report');setError('')
    try{
      const report=await apiRequest(`/trainer/students/${student.id}/report`,{token})
      const rows=[['Data','Treino','Volume','Carga máxima','Séries','Observação']]
      for(const item of report.sessions||[])rows.push([
        new Date(item.completedAt).toLocaleDateString('pt-BR'),item.workoutName,
        Math.round(Number(item.volume||0)),Number(item.maxWeight||0).toFixed(1),item.setCount||0,item.notes||''
      ])
      const csv=rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(';')).join('\n')
      const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'})
      const url=URL.createObjectURL(blob)
      const a=document.createElement('a');a.href=url;a.download=`atlas-${student.name.toLowerCase().replace(/[^a-z0-9]+/gi,'-')}-relatorio.csv`;a.click()
      URL.revokeObjectURL(url)
      feedback.success('Relatório gerado','O arquivo CSV foi baixado.',{key:'report-downloaded'})
    }catch(e){setError(e.message)}finally{setBusy('')}
  }

  const copyTargets=(backend.students||[]).filter(st=>st.id!==student.id).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))
  const copyTarget=copyTargets.find(st=>st.id===copyStudentId)||null
  const dayLabels=['D','S','T','Q','Q','S','S']
  const dayNames=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']

  const openCopyWorkout=workout=>{
    const firstTarget=copyTargets[0]||null
    setCopyWorkout(workout)
    setCopyStudentId(firstTarget?.id||'')
    const allowed=firstTarget?.availability||[]
    const preferred=(workout.scheduledDays||[]).filter(day=>allowed.includes(day))
    setCopyDays(preferred.length?preferred:(allowed[0]!=null?[allowed[0]]:[]))
    setError('')
  }

  const chooseCopyTarget=id=>{
    const target=copyTargets.find(st=>st.id===id)||null
    setCopyStudentId(id)
    const allowed=target?.availability||[]
    const preferred=(copyWorkout?.scheduledDays||[]).filter(day=>allowed.includes(day))
    setCopyDays(preferred.length?preferred:(allowed[0]!=null?[allowed[0]]:[]))
  }

  const toggleCopyDay=day=>{
    if(!copyTarget?.availability?.includes(day))return
    setCopyDays(days=>days.includes(day)?days.filter(x=>x!==day):[...days,day].sort((a,b)=>a-b))
  }

  const confirmCopyWorkout=async()=>{
    if(!copyWorkout||!copyStudentId||!copyDays.length)return
    setBusy('copy');setError('')
    try{
      const targetName=copyTarget?.name||'aluno selecionado'
      await apiRequest('/workouts/'+copyWorkout.id+'/copy',{token,method:'POST',body:{studentId:copyStudentId,scheduledDays:copyDays}})
      await refreshBackend()
      setCopyWorkout(null);setCopyStudentId('');setCopyDays([])
      feedback.success('Treino exportado',`Uma cópia foi criada para ${targetName}.`,{key:'workout-exported'})
    }catch(e){setError(e.message)}finally{setBusy('')}
  }

  const unlinkStudent=async()=>{
    setBusy('unlink');setError('')
    try{
      await apiRequest(`/trainer/students/${student.id}`,{token,method:'DELETE'})
      setUnlinkOpen(false)
      setPage('students')
      await refreshBackend()
      feedback.success('Aluno desvinculado',`O vínculo com ${student.name} foi encerrado. O histórico continua salvo.`,{key:'student-unlinked'})
    }catch(e){setError(e.message)}finally{setBusy('')}
  }

  const p=progress||{summary:{},sessions:[],exercises:[]}
  const maxVolume=Math.max(1,...(p.sessions||[]).map(x=>Number(x.volume||0)))
  const maxSessionWeight=Math.max(1,...(p.sessions||[]).map(x=>Number(x.maxWeight||0)))
  const annotations=p.annotations || []

  return <div className="page-stack"><button className="back-link" onClick={()=>setPage('students')}><ArrowLeft size={17}/> Voltar aos alunos</button>
    <section className="student-profile-head"><Avatar initials={initials} size="lg" src={student.avatarUrl}/><div><Badge>Aluno vinculado</Badge><h1>{student.name}</h1><p>{student.email}</p></div><div className="profile-actions"><button className="danger-outline-btn" disabled={busy==='unlink'} onClick={()=>setUnlinkOpen(true)}><UserMinus size={17}/> Desvincular</button><button className="secondary-btn" disabled={busy==='report'} onClick={downloadReport}><Download size={17}/> {busy==='report'?'Gerando...':'Relatório CSV'}</button><button className="primary-btn" onClick={()=>setPage('builder')}><Plus size={17}/> Novo treino</button></div></section>
    <div className="stats-grid"><StatCard icon={CalendarDays} label="Disponibilidade" value={student.availability?.length||0} detail="dias por semana"/><StatCard icon={Dumbbell} label="Treinos prescritos" value={workouts.length} detail="no Atlas"/><StatCard icon={Check} label="Treinos concluídos" value={completed.length} detail="sessões finalizadas"/></div>
    <div className="detail-tabs"><button className={tab==='workouts'?'active':''} onClick={()=>setTab('workouts')}>Treinos criados</button><button className={tab==='history'?'active':''} onClick={()=>setTab('history')}>Histórico</button><button className={tab==='progress'?'active':''} onClick={()=>setTab('progress')}>Evolução</button></div>

    {tab==='workouts'&&<section className="panel no-pad"><div className="detail-workout-list">{workouts.length?workouts.map(w=><div className="detail-workout-row" key={w.id}><span className="workout-icon"><Dumbbell size={18}/></span><div><strong>{w.name}</strong><small>{w.estimatedMinutes||0} min · {(w.scheduledDays||[]).map(d=>['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][d]).join(' · ')||'Sem dias'}</small></div><Badge tone={w.status==='Realizado'?'green':w.status==='Não Realizado'?'gray':'light'}>{w.status}</Badge><button className="secondary-btn compact export-workout-btn" disabled={!copyTargets.length} onClick={()=>openCopyWorkout(w)}><Share2 size={15}/> Exportar</button></div>):<div className="empty-state">Nenhum treino prescrito.</div>}</div></section>}

    {tab==='history'&&<section className="panel no-pad"><div className="history-list">{workouts.filter(w=>w.latestSession).length?workouts.filter(w=>w.latestSession).map(w=><div className="history-row detail-history" key={w.id}><div className="history-date">{new Date(w.latestSession.completedAt||w.latestSession.startedAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'}).toUpperCase()}</div><div className="history-main"><strong>{w.name}</strong><small>{w.model}</small></div><Badge tone={w.latestSession.completedAt?'green':'light'}>{w.latestSession.completedAt?'Realizado':'Em andamento'}</Badge></div>):<div className="empty-state">Nenhuma sessão registrada.</div>}</div></section>}

    {tab==='progress'&&<section className="page-stack nested-stack">{busy==='progress'&&!progress?<LoadingStatus variant="list" className="panel">Carregando evolução…</LoadingStatus>:<>
      <div className="stats-grid"><StatCard icon={Trophy} label="Concluídos" value={p.summary?.completedWorkouts||0}/><StatCard icon={Activity} label="Volume total" value={Math.round(Number(p.summary?.totalVolume||0)).toLocaleString('pt-BR')}/><StatCard icon={Dumbbell} label="Carga máxima" value={`${Number(p.summary?.maxWeight||0).toFixed(1)} kg`}/></div>
      <section className="panel"><div className="panel-head"><div><h3>Volume por treino</h3><p>Frequência e carga registradas.</p></div><LineChart size={20}/></div>{p.sessions?.length?<div className="progress-bars">{p.sessions.slice(-12).map(x=><div className="progress-bar-row" key={x.id}><span>{new Date(x.completedAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})}</span><div><i style={{width:`${Math.max(4,Number(x.volume||0)/maxVolume*100)}%`}}></i></div><strong>{Math.round(Number(x.volume||0))}</strong></div>)}</div>:<div className="empty-state compact-empty">Sem dados de treino concluído.</div>}</section>
      <section className="panel"><div className="panel-head"><div><h3>Carga máxima ao longo do tempo</h3><p>Maior carga por sessão concluída.</p></div><Dumbbell size={20}/></div>{p.sessions?.length?<div className="progress-bars max-load-bars">{p.sessions.slice(-12).map(x=><div className="progress-bar-row" key={'trainer-load-'+x.id}><span>{new Date(x.completedAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})}</span><div><i style={{width:`${Math.max(4,Number(x.maxWeight||0)/maxSessionWeight*100)}%`}}></i></div><strong>{Number(x.maxWeight||0).toFixed(1)} kg</strong></div>)}</div>:<div className="empty-state compact-empty">Sem dados de carga.</div>}</section>
      <section className="panel"><div className="panel-head"><div><h3>Cargas por exercício</h3><p>Melhores marcas do aluno.</p></div><Dumbbell size={20}/></div>{p.exercises?.length?<div className="progress-exercise-list">{p.exercises.map(ex=><div key={ex.name}><strong>{ex.name}</strong><span>{Number(ex.maxWeight||0).toFixed(1)} kg</span><small>{ex.sessions} sessão(ões)</small></div>)}</div>:<div className="empty-state compact-empty">Sem séries registradas.</div>}</section>
      <section className="panel"><div className="panel-head"><div><h3>Anotações do aluno</h3><p>Comentários salvos nas séries executadas.</p></div><MessageCircle size={20}/></div>{annotations.length?<div className="training-notes-list">{annotations.slice(0,30).map(note=><div key={note.id}><strong>{note.exerciseName} · série {note.setNumber}</strong><span>{note.notes}</span><small>{note.workoutName} · {new Date(note.completedAt).toLocaleDateString('pt-BR')}</small></div>)}</div>:<div className="empty-state compact-empty">Nenhuma anotação registrada.</div>}</section>
    </>}</section>}

    {unlinkOpen&&<div className="modal-backdrop" onClick={()=>busy!=='unlink'&&setUnlinkOpen(false)}><div className="standard-modal unlink-student-modal" onClick={e=>e.stopPropagation()}>
      <button className="modal-close" disabled={busy==='unlink'} onClick={()=>setUnlinkOpen(false)}><X size={18}/></button>
      <div className="modal-icon danger-modal-icon"><UserMinus size={22}/></div>
      <h2>Desvincular {student.name}?</h2>
      <p>O acompanhamento ativo será encerrado. A conta do aluno, treinos, sessões, histórico e mensagens antigas não serão apagados.</p>
      <div className="unlink-warning"><strong>Depois da desvinculação</strong><span>Você não poderá criar novos treinos nem enviar novas mensagens até que um novo vínculo seja criado.</span></div>
      <div className="modal-actions-row"><button className="secondary-btn" disabled={busy==='unlink'} onClick={()=>setUnlinkOpen(false)}>Cancelar</button><button className="danger-btn" disabled={busy==='unlink'} onClick={unlinkStudent}>{busy==='unlink'?'Desvinculando...':<><UserMinus size={17}/> Desvincular aluno</>}</button></div>
    </div></div>}

    {copyWorkout&&<div className="modal-backdrop" onClick={()=>setCopyWorkout(null)}><div className="standard-modal copy-workout-modal" onClick={e=>e.stopPropagation()}>
      <button className="modal-close" onClick={()=>setCopyWorkout(null)}><X size={18}/></button>
      <div className="modal-icon"><Share2 size={22}/></div><h2>Exportar treino</h2>
      <p>Copiar <strong>{copyWorkout.name}</strong> de {student.name} para outro aluno vinculado.</p>
      <label className="field-label">Aluno de destino</label>
      <select value={copyStudentId} onChange={e=>chooseCopyTarget(e.target.value)}><option value="">Selecione</option>{copyTargets.map(target=><option key={target.id} value={target.id}>{target.name}</option>)}</select>
      {copyTarget&&<><label className="field-label">Dias para o aluno de destino</label><div className="weekday-picker copy-days-picker">{dayLabels.map((label,day)=><button type="button" key={day} disabled={!copyTarget.availability?.includes(day)} className={copyDays.includes(day)?'active':''} onClick={()=>toggleCopyDay(day)}>{label}</button>)}</div><div className="availability-summary"><strong>{copyDays.length} dia(s) selecionado(s)</strong><span>{copyDays.map(day=>dayNames[day]).join(' · ')||'Selecione os dias'}</span></div></>}
      {!copyTargets.length&&<div className="app-error-banner">Você precisa ter outro aluno vinculado para exportar este treino.</div>}
      <button className="primary-btn full" disabled={busy==='copy'||!copyStudentId||!copyDays.length} onClick={confirmCopyWorkout}>{busy==='copy'?'Exportando...':'Exportar treino'} <Share2 size={17}/></button>
    </div></div>}
  </div>
}

function ExerciseLibrary({ setPage, token, selection = [], onToggleSelection, onRemoveSelection, onClearSelection, onConfirmSelection, pickerMode = false, pickerTitle = '', onCancelPicker }) {
  const [source,setSource]=useState('personal')
  const [items,setItems]=useState([])
  const [externalItems,setExternalItems]=useState([])
  const [filters,setFilters]=useState({name:'',category:'',muscle:''})
  const [modal,setModal]=useState(false)
  const [videoSrc,setVideoSrc]=useState('')
  const [videoTitle,setVideoTitle]=useState('')
  const [busy,setBusy]=useState('load')
  const setError=useActionError()
  const feedback=useFeedback()

  const load=async(next=filters)=>{setBusy('load');setError('');try{const q=new URLSearchParams();Object.entries(next).forEach(([k,v])=>{if(String(v||'').trim())q.set(k,String(v).trim())});setItems(await apiRequest(`/exercises${q.toString()?`?${q.toString()}`:''}`,{token}))}catch(e){setError(e.message)}finally{setBusy('')}}
  const loadExternal=async()=>{setBusy('external');setError('');try{const q=new URLSearchParams();if(filters.name.trim())q.set('search',filters.name.trim());const data=await apiRequest(`/exercises/external?${q}`,{token});setExternalItems(data.items||[])}catch(e){setError(e.message)}finally{setBusy('')}}
  useEffect(()=>{load()},[])
  useEffect(()=>{if(source==='external'&&!externalItems.length)loadExternal()},[source])

  const submit=async(payload)=>{if(!payload.name.trim())return;setBusy('save');setError('');try{let videoBase64='',videoMime='',videoFilename='';if(payload.videoFile){videoBase64=await fileToDataUrl(payload.videoFile);videoMime=payload.videoFile.type;videoFilename=payload.videoFile.name}const created=await apiRequest('/exercises',{token,method:'POST',body:{name:payload.name,category:payload.category,muscleGroups:payload.muscleGroups,description:payload.description,videoUrl:payload.videoUrl,videoBase64,videoMime,videoFilename}});setModal(false);await load();if(pickerMode&&created?.id&&onToggleSelection)onToggleSelection(created,'personal');feedback.success('Exercício salvo',pickerMode?'Salvo na biblioteca e adicionado à seleção.':'O exercício foi adicionado à sua biblioteca.',{key:'exercise-saved'})}catch(e){setError(e.message)}finally{setBusy('')}}
  const play=async(ex)=>{setError('');try{if(videoSrc.startsWith('blob:'))URL.revokeObjectURL(videoSrc);if(ex.videoUrl){setVideoSrc(ex.videoUrl);setVideoTitle(ex.name);return}if(ex.hasUploadedVideo){const blob=await apiBlob(`/exercises/${ex.id}/video`,token);setVideoSrc(URL.createObjectURL(blob));setVideoTitle(ex.name)}}catch(e){setError(e.message)}}
  const remove=async id=>{setBusy(id);setError('');try{await apiRequest(`/exercises/${id}`,{token,method:'DELETE'});await load();feedback.success('Exercício removido','O item saiu da sua biblioteca.',{key:'exercise-removed'})}catch(e){setError(e.message)}finally{setBusy('')}}
  const display=source==='personal'?items:externalItems
  const loading=busy===(source==='personal'?'load':'external')

  return <div className={`page-stack library-page${selection.length?' has-selection-tray':''}${pickerMode?' library-picker-page':''}`}>
    {pickerMode&&<div className="library-picker-topbar">
      <button type="button" className="back-link" onClick={onCancelPicker}><ArrowLeft size={17}/> Voltar à prescrição</button>
      <button type="button" className="secondary-btn compact" onClick={()=>setModal(true)}><Plus size={15}/> Novo exercício</button>
    </div>}
    <section className="page-heading action-heading">
      <div>
        <span className="eyebrow">{pickerMode?'Seleção de exercícios':'Biblioteca'}</span>
        <h1>{pickerMode?'Escolher exercícios':'Exercícios'}</h1>
        <p>{pickerMode?`Toque nos exercícios para incluir em "${pickerTitle||'Prescrição'}".`:'Selecione vários exercícios para montar um treino ou consulte a base externa.'}</p>
      </div>
      {!pickerMode&&<button type="button" className="primary-btn" onClick={()=>setModal(true)}><Plus size={18}/> Novo exercício</button>}
    </section>
    <section className="panel library-search-panel" aria-label="Pesquisar exercícios">
      <div className="library-switch" role="group" aria-label="Origem dos exercícios">
        <button type="button" aria-pressed={source==='personal'} onClick={()=>setSource('personal')}>Pessoal</button>
        <button type="button" aria-pressed={source==='external'} onClick={()=>setSource('external')}>Externa · wger</button>
      </div>
      <form className="library-search-form" onSubmit={event=>{event.preventDefault();if(!loading)(source==='personal'?load():loadExternal())}}>
        <label className="library-query">Nome do exercício
          <input type="search" value={filters.name} onChange={e=>setFilters(v=>({...v,name:e.target.value}))} placeholder="Ex.: agachamento"/>
        </label>
        {source==='personal'&&<>
          <label>Categoria<input value={filters.category} onChange={e=>setFilters(v=>({...v,category:e.target.value}))} placeholder="Ex.: força"/></label>
          <label>Grupo muscular<input value={filters.muscle} onChange={e=>setFilters(v=>({...v,muscle:e.target.value}))} placeholder="Ex.: pernas"/></label>
        </>}
        <button type="submit" className="secondary-btn library-submit" disabled={loading}><Search size={16} aria-hidden="true"/>{loading?'Buscando…':'Buscar'}</button>
      </form>
    </section>
    {loading&&!display.length?<LoadingStatus variant="list" className="panel">Carregando exercícios…</LoadingStatus>:display.length?<div className="exercise-library-grid">{display.map(ex=>{
      const selected=isExerciseSelected(selection,ex,source)
      return <article className={`panel exercise-library-card${selected?' is-selected':''}`} key={ex.id}>
        <div className="panel-head">
          <div><h3>{ex.name}</h3><p>{source==='external'?'Biblioteca externa · wger':ex.category || 'Sem categoria'}</p></div>
          {source==='personal'&&!pickerMode&&<button type="button" className="remove-btn" aria-label="Excluir exercício" disabled={busy===ex.id} onClick={()=>remove(ex.id)}><X size={16}/></button>}
        </div>
        {ex.imageUrl&&<img className="external-exercise-image" src={ex.imageUrl} alt=""/>}
        <div className="muscle-tags">{(ex.muscleGroups||[]).slice(0,6).map(m=><span key={m}>{m}</span>)}</div>
        <p className="exercise-description">{ex.description || 'Sem descrição.'}</p>
        <div className="exercise-card-actions">
          {(ex.videoUrl||ex.hasUploadedVideo)&&<button type="button" className="secondary-btn compact" onClick={()=>play(ex)}><Video size={16}/> Ver vídeo</button>}
          <button type="button" aria-pressed={selected} className={selected?'select-exercise-btn selected':'select-exercise-btn'} onClick={()=>onToggleSelection?onToggleSelection(ex,source):setPage('builder')}>
            {selected?<><Check size={15}/> Selecionado</>:<><Plus size={15}/> Selecionar</>}
          </button>
        </div>
      </article>
    })}</div>:<section className="panel empty-state"><BookOpen size={34}/><h3>Nenhum exercício encontrado</h3><p>{source==='external'?'Tente outra busca na biblioteca externa.':'Cadastre o primeiro exercício ou ajuste os filtros.'}</p></section>}
    <ExerciseSelectionTray
      items={selection}
      confirmLabel={pickerMode?'Adicionar à prescrição':'Usar no treino'}
      floatingOverNav={!pickerMode}
      onRemove={onRemoveSelection}
      onClear={onClearSelection}
      onConfirm={onConfirmSelection}
    />
    {modal&&<CreateExerciseModal busy={busy==='save'} onClose={()=>setModal(false)} onSubmit={submit}/>}
    {videoSrc&&<div className="modal-backdrop" onClick={()=>{if(videoSrc.startsWith('blob:'))URL.revokeObjectURL(videoSrc);setVideoSrc('')}}><div className="video-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>{if(videoSrc.startsWith('blob:'))URL.revokeObjectURL(videoSrc);setVideoSrc('')}}><X size={18}/></button><h3>{videoTitle}</h3><VideoPlayer src={videoSrc} title={videoTitle} autoPlay showExternalLink/></div></div>}
  </div>
}

function Workouts({ setPage, token, backend, onOpenBuilder, onEditWorkout }) {
  const [query,setQuery]=useState('')
  const [tab,setTab]=useState('workouts')
  const [statusFilter,setStatusFilter]=useState('')
  const [templates,setTemplates]=useState([])
  const setError=useActionError()
  const [busy,setBusy]=useState('')
  const feedback=useFeedback()
  const loadTemplates=async()=>{setBusy('templates');setError('');try{setTemplates(await apiRequest('/templates',{token}))}catch(e){setError(e.message)}finally{setBusy('')}}
  useEffect(()=>{loadTemplates()},[token])

  const rows=(backend.workouts||[]).map(w=>({id:w.id,name:w.name,student:w.studentName||'Aluno não identificado',routine:(w.scheduledDays||[]).map(d=>['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][d]).join(' · ')||'Rotina livre',prescriptionCount:workoutPrescriptions(w).length,hasStarted:!!w.latestSession,status:w.status||'Pendente',dueState:w.status==='Realizado'?'Realizado':w.status==='Não Realizado'?'Vencido':'A vencer'}))
  const q=query.trim().toLowerCase()
  const filtered=rows.filter(w=>{const matches=!q||(w.name+' '+w.student+' '+w.status+' '+w.dueState).toLowerCase().includes(q);return matches&&(!statusFilter||w.dueState===statusFilter)})
  const filteredTemplates=templates.filter(t=>!q||((t.name||'')+' '+(t.description||'')).toLowerCase().includes(q))
  const toneFor=status=>status==='Realizado'?'green':status==='Não Realizado'?'gray':'light'
  const removeTemplate=async id=>{setBusy(id);setError('');try{await apiRequest('/templates/'+id,{token,method:'DELETE'});await loadTemplates();feedback.success('Template removido','O template foi excluído.',{key:'template-removed'})}catch(e){setError(e.message)}finally{setBusy('')}}
  const statusOptions=[['','Todos'],['A vencer','A vencer'],['Realizado','Realizados'],['Vencido','Vencidos']]

  return <div className="page-stack workouts-page">
    <section className="page-heading action-heading">
      <div><span className="eyebrow">Prescrição</span><h1>Treinos & templates</h1><p>Gerencie prescrições ativas e modelos reutilizáveis.</p></div>
      <div className="heading-actions workouts-header-actions">
        <button type="button" className="secondary-btn" onClick={()=>setPage('templateBuilder')}><Plus size={16}/> Novo template</button>
        <button type="button" className="primary-btn" onClick={()=>onOpenBuilder('')}><Plus size={16}/> Criar treino</button>
      </div>
    </section>

    <div className="workouts-switch" role="tablist" aria-label="Seções de prescrição">
      <button type="button" role="tab" aria-selected={tab==='workouts'} className={tab==='workouts'?'active':''} onClick={()=>setTab('workouts')}>
        <span>Treinos prescritos</span><em>{rows.length}</em>
      </button>
      <button type="button" role="tab" aria-selected={tab==='templates'} className={tab==='templates'?'active':''} onClick={()=>setTab('templates')}>
        <span>Templates</span><em>{templates.length}</em>
      </button>
    </div>

    <div className="workouts-controls">
      <div className="search-box workouts-search">
        <Search size={17}/>
        <input value={query} onChange={e=>setQuery(e.target.value)} placeholder={tab==='workouts'?'Buscar por treino ou aluno':'Buscar template por nome'}/>
        {query&&<button type="button" className="search-clear-btn" aria-label="Limpar busca" onClick={()=>setQuery('')}><X size={15}/></button>}
      </div>
      {tab==='workouts'&&<div className="workouts-status-chips" role="group" aria-label="Filtrar por situação">
        {statusOptions.map(([val,label])=><button key={val||'all'} type="button" aria-pressed={statusFilter===val} className={statusFilter===val?'active':''} onClick={()=>setStatusFilter(val)}>{label}</button>)}
      </div>}
    </div>

    {tab==='workouts'
      ? filtered.length
        ? <section className="workout-cards-list">
            {filtered.map(w=><article className="panel workout-item-card" key={w.id}>
              <div className="workout-item-main">
                <span className="workout-icon"><Dumbbell size={18}/></span>
                <div className="workout-item-copy">
                  <div className="workout-item-title-row">
                    <h3>{w.name}</h3>
                    <Badge tone={toneFor(w.status)}>{w.status}</Badge>
                  </div>
                  <div className="workout-item-meta">
                    <span><UserRound size={13}/> {w.student}</span>
                    <span><CalendarDays size={13}/> {w.routine}</span>
                    <span><ListChecks size={13}/> {w.prescriptionCount} {w.prescriptionCount===1?'prescrição':'prescrições'}</span>
                  </div>
                </div>
              </div>
              <button type="button" className="workout-edit-btn" disabled={w.hasStarted} title={w.hasStarted?'Treinos já iniciados não podem ser editados.':'Editar treino'} aria-label={w.hasStarted?'Treino iniciado':'Editar treino'} onClick={()=>onEditWorkout(w.id)}><Pencil size={16}/></button>
            </article>)}
          </section>
        : <section className="panel workouts-empty">
            <span className="workouts-empty-icon" aria-hidden="true"><Dumbbell size={24}/></span>
            <h3>{rows.length?'Nenhum treino encontrado':'Nenhum treino prescrito ainda'}</h3>
            <p>{rows.length?'Tente ajustar a busca ou limpar o filtro de situação.':'Crie o primeiro plano para começar a acompanhar a evolução dos seus alunos.'}</p>
            {rows.length
              ? <button type="button" className="secondary-btn" onClick={()=>{setQuery('');setStatusFilter('')}}>Limpar filtros</button>
              : <button type="button" className="primary-btn" onClick={()=>onOpenBuilder('')}><Plus size={16}/> Criar primeiro treino</button>}
          </section>
      : busy==='templates'&&!templates.length
        ? <LoadingStatus variant="list" className="panel">Carregando templates…</LoadingStatus>
        : filteredTemplates.length
          ? <section className="template-grid">
              {filteredTemplates.map(t=>{
                const prescCount=t.prescriptions?.length||1
                const exCount=(t.prescriptions||[{exercises:t.exercises||[]}]).reduce((sum,p)=>sum+(p.exercises?.length||0),0)
                return <article className="panel template-card" key={t.id}>
                  <div className="panel-head">
                    <div><h3>{t.name}</h3><p>{t.description||'Modelo reutilizável de prescrição'}</p></div>
                    <button type="button" className="remove-btn" aria-label="Excluir template" disabled={busy===t.id} onClick={()=>removeTemplate(t.id)}><X size={16}/></button>
                  </div>
                  <div className="template-meta">
                    <span><ListChecks size={14}/> {prescCount} {prescCount===1?'prescrição':'prescrições'}</span>
                    <span><Dumbbell size={14}/> {exCount} {exCount===1?'exercício':'exercícios'}</span>
                  </div>
                  <div className="template-actions">
                    <button type="button" className="primary-btn compact" onClick={()=>onOpenBuilder(t.id)}>Usar template</button>
                  </div>
                </article>
              })}
            </section>
          : <section className="panel workouts-empty">
              <span className="workouts-empty-icon" aria-hidden="true"><ListChecks size={24}/></span>
              <h3>{templates.length?'Nenhum template encontrado':'Nenhum template criado'}</h3>
              <p>{templates.length?'Nenhum modelo corresponde à sua busca.':'Crie um modelo reutilizável para prescrever treinos mais rápido.'}</p>
              {templates.length
                ? <button type="button" className="secondary-btn" onClick={()=>setQuery('')}>Limpar busca</button>
                : <button type="button" className="primary-btn" onClick={()=>setPage('templateBuilder')}><Plus size={16}/> Criar template</button>}
            </section>}
  </div>
}

function TemplateBuilder({ setPage, token, backend, refreshBackend }) {
  return <WorkoutBuilder setPage={setPage} token={token} backend={backend} refreshBackend={refreshBackend} templateMode/>
}

function WorkoutBuilder({ setPage, token, backend, refreshBackend, initialTemplateId = '', initialWorkoutId = '', initialExercises = [], templateMode: initialTemplateMode = false }) {
  const [modeState,setModeState]=useState(Boolean(initialTemplateMode)&&!initialWorkoutId)
  const templateMode=!initialWorkoutId&&modeState
  const linkedStudents=backend.students||[]
  const templates=backend.templates||[]
  const personalLibrary=backend.exercises||[]
  const [syncing,setSyncing]=useState(true)
  const [studentQuery,setStudentQuery]=useState('')
  const [studentOpen,setStudentOpen]=useState(false)
  const [selectedStudentId,setSelectedStudentId]=useState('')
  const [workoutDays,setWorkoutDays]=useState([])
  const [workoutName,setWorkoutName]=useState('')
  const [description,setDescription]=useState('')
  const [notes,setNotes]=useState('')
  const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`
  const normalizeItem=(ex={})=>({id:uid(),exerciseId:(ex.source==='wger'||ex.source==='external')?null:(ex.exerciseId||ex.id||null),name:ex.name||'',sets:String(ex.sets??3),reps:String(ex.reps??10),weight:String(ex.suggestedWeight??ex.weight??0),rest:String(ex.restSeconds??ex.rest??60),notes:ex.notes||'',videoUrl:ex.videoUrl||''})
  const makePrescription=(src={})=>({localId:uid(),id:src.id||null,name:src.name||'',notes:src.notes||'',estimatedMinutes:String(src.estimatedMinutes??45),scheduledDays:[...(src.scheduledDays||[])],items:(src.exercises||src.items||[]).map(normalizeItem)})
  const [initialSeed]=useState(()=>{
    if(initialWorkoutId)return{prescriptions:[],editingPrescription:null,prefilled:null}
    const seededList=Array.isArray(initialExercises)?initialExercises.filter(Boolean):[]
    const first=makePrescription(seededList.length?{items:seededList}:{})
    const prefilled=seededList.length&&first.items.length
      ?{prescriptionId:first.localId,firstId:first.items[0].id,count:first.items.length,names:first.items.map(i=>i.name)}
      :null
    return{prescriptions:[first],editingPrescription:first.localId,prefilled}
  })
  const [prescriptions,setPrescriptions]=useState(initialSeed.prescriptions)
  const [editingPrescription,setEditingPrescription]=useState(initialSeed.editingPrescription)
  const [loadedWorkoutId,setLoadedWorkoutId]=useState('')
  const [loadedTemplateId,setLoadedTemplateId]=useState(initialTemplateId||'')
  const [loadedTemplateSnapshot,setLoadedTemplateSnapshot]=useState('')
  const [editingItem,setEditingItem]=useState(null)
  const [prefilledSummary]=useState(initialSeed.prefilled)
  const [pickerTargetId,setPickerTargetId]=useState('')
  const [pickerSelection,setPickerSelection]=useState([])
  const [busy,setBusy]=useState('')
  const [saveError,setSaveError]=useState('')
  const [validationMode,setValidationMode]=useState(null)
  const feedback=useFeedback()
  const dayLabels=['D','S','T','Q','Q','S','S']
  const dayNames=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']

  useEffect(()=>{let active=true;Promise.resolve(refreshBackend()).finally(()=>{if(active)setSyncing(false)});return()=>{active=false}},[])
  useEffect(()=>{
    if(prefilledSummary){
      const title=prefilledSummary.count===1?'1 exercício adicionado':`${prefilledSummary.count} exercícios adicionados`
      const preview=prefilledSummary.names.slice(0,2).join(', ')+(prefilledSummary.count>2?` e +${prefilledSummary.count-2}`:'')
      feedback.success(title,`${preview} já estão na primeira prescrição.`,{key:'builder-prefill-exercise'})
    }
  },[prefilledSummary])

  const sortedStudents=useMemo(()=>[...linkedStudents].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')),[linkedStudents])
  const matches=sortedStudents.filter(st=>{const q=studentQuery.trim().toLowerCase();return !q||st.name.toLowerCase().includes(q)||st.email.toLowerCase().includes(q)})
  const selectedStudent=linkedStudents.find(st=>st.id===selectedStudentId)||null
  const availableDays=selectedStudent?.availability||[]

  useEffect(()=>{
    if(!initialWorkoutId||loadedWorkoutId===initialWorkoutId)return
    const workout=backend.workouts?.find(w=>w.id===initialWorkoutId)
    if(!workout)return
    const loadedPrescriptions=workoutPrescriptions(workout)
    const days=[...new Set([...(workout.scheduledDays||[]),...loadedPrescriptions.flatMap(p=>p.scheduledDays||[])])].map(Number).filter(d=>Number.isInteger(d)&&d>=0&&d<=6).sort((a,b)=>a-b)
    setSelectedStudentId(workout.studentId||'');setWorkoutDays(days);setWorkoutName(workout.name||'');setDescription(workout.description||'');setNotes(workout.notes||'')
    setPrescriptions(loadedPrescriptions.map(p=>makePrescription(p)))
    setLoadedWorkoutId(initialWorkoutId)
  },[initialWorkoutId,loadedWorkoutId,backend.workouts])

  const templateSnapshot=(nameVal,descVal,notesVal,list)=>JSON.stringify({
    name:String(nameVal||'').trim(),
    description:String(descVal||'').trim(),
    notes:String(notesVal||'').trim(),
    prescriptions:(list||[]).map(p=>({
      name:String(p.name||'').trim(),
      notes:String(p.notes||'').trim(),
      estimatedMinutes:Number(p.estimatedMinutes)||0,
      items:(p.items||[]).map(ex=>({
        exerciseId:ex.exerciseId||null,
        name:String(ex.name||'').trim(),
        sets:Math.max(1,parseInt(ex.sets,10)||1),
        reps:Math.max(1,parseInt(ex.reps,10)||1),
        weight:Math.max(0,Number(String(ex.weight).replace(',','.'))||0),
        rest:Math.max(0,parseInt(ex.rest,10)||0),
        notes:String(ex.notes||'').trim(),
        videoUrl:normalizeVideoUrl(ex.videoUrl)
      }))
    }))
  })

  const applyTemplate=id=>{
    if(!id){setLoadedTemplateId('');setLoadedTemplateSnapshot('');return}
    const t=templates.find(x=>x.id===id);if(!t)return
    const source=Array.isArray(t.prescriptions)&&t.prescriptions.length
      ?t.prescriptions
      :[{name:t.name,notes:t.notes,estimatedMinutes:t.estimatedMinutes,scheduledDays:[],exercises:t.exercises||[]}]
    const nextPrescriptions=source.map(p=>makePrescription({...p,scheduledDays:[]}))
    const nextName=t.name||''
    const nextDesc=t.description||''
    const nextNotes=t.notes||''
    setLoadedTemplateId(t.id)
    setLoadedTemplateSnapshot(templateSnapshot(nextName,nextDesc,nextNotes,nextPrescriptions))
    setWorkoutName(nextName)
    setDescription(nextDesc)
    setNotes(nextNotes)
    setPrescriptions(nextPrescriptions)
    if(nextPrescriptions[0])setEditingPrescription(nextPrescriptions[0].localId)
  }
  useEffect(()=>{if(initialTemplateId&&templates.length&&!initialWorkoutId&&!templateMode)applyTemplate(initialTemplateId)},[initialTemplateId,templates.length])

  const chooseStudent=st=>{
    setSelectedStudentId(st.id);setStudentQuery('');setStudentOpen(false)
    const allowed=st.availability||[]
    setWorkoutDays(current=>current.filter(day=>allowed.includes(day)))
  }
  const toggleWorkoutDay=day=>{
    if(!availableDays.includes(day))return
    setWorkoutDays(current=>current.includes(day)?current.filter(x=>x!==day):[...current,day].sort((a,b)=>a-b))
  }
  const switchBuilderMode=nextTemplate=>{
    if(initialWorkoutId||nextTemplate===modeState)return
    setModeState(nextTemplate)
    setValidationMode(null)
    setSaveError('')
    if(!nextTemplate){
      const allowed=selectedStudent?.availability||[]
      setWorkoutDays(current=>current.filter(day=>allowed.includes(day)))
    }
  }

  const updatePrescription=(id,key,value)=>setPrescriptions(v=>v.map(p=>p.localId===id?{...p,[key]:value}:p))
  function addPrescription() {
    const next=makePrescription()
    setPrescriptions(current=>[...current,next])
    setEditingPrescription(next.localId)
  }
  function showPrescriptionChip(id) {
    requestAnimationFrame(()=>document.getElementById('prescription-chip-'+id)?.focus())
  }
  function duplicatePrescription(original) {
    const copy={
      ...original, id:null, localId:uid(), name:(original.name.trim()||'Sem nome')+' - cópia',
      scheduledDays:[...original.scheduledDays], items:original.items.map(item=>({...item,id:uid()}))
    }
    setPrescriptions(current=>current.flatMap(p=>p.localId===original.localId?[p,copy]:[p]))
    showPrescriptionChip(copy.localId)
  }
  function finishPrescription(id) {
    setEditingPrescription(null)
    showPrescriptionChip(id)
  }
  const removePrescription=id=>setPrescriptions(v=>v.length>1?v.filter(p=>p.localId!==id):v)
  const addSelectedExercises=(prescriptionId,selectedItems)=>{
    if(!selectedItems.length)return
    const created=selectedItems.map(normalizeItem)
    setPrescriptions(current=>current.map(p=>p.localId===prescriptionId?{...p,items:[...p.items,...created]}:p))
    setPickerTargetId('')
    setPickerSelection([])
    setEditingPrescription(prescriptionId)
    const count=created.length
    feedback.success(
      count===1?'1 exercício adicionado':`${count} exercícios adicionados`,
      count===1?`"${created[0].name}" foi incluído na prescrição.`:`${created.slice(0,2).map(i=>i.name).join(', ')}${count>2?` e +${count-2}`:''} foram incluídos na prescrição.`,
      {key:'builder-picker-added'}
    )
  }
  function addItem(pid) {
    const item=normalizeItem()
    setPrescriptions(current=>current.map(p=>p.localId===pid?{...p,items:[...p.items,item]}:p))
    setEditingItem(item.id)
    requestAnimationFrame(()=>document.getElementById('plan-field-exercise-'+item.id)?.focus())
  }
  const changeItem=(pid,id,patch)=>setPrescriptions(current=>current.map(p=>p.localId===pid?{...p,items:p.items.map(ex=>ex.id===id?{...ex,...patch}:ex)}:p))
  const removeItem=(pid,id)=>setPrescriptions(current=>current.map(p=>p.localId===pid?{...p,items:p.items.filter(ex=>ex.id!==id)}:p))
  function duplicateItem(pid,original) {
    const copy={...original,id:uid(),name:(original.name.trim()||'Sem nome')+' - cópia'}
    setPrescriptions(current=>current.map(p=>p.localId===pid?{...p,items:p.items.flatMap(ex=>ex.id===original.id?[ex,copy]:[ex])}:p))
    requestAnimationFrame(()=>document.getElementById('item-chip-'+copy.id)?.focus())
  }
  const mapped=(mode='workout')=>prescriptions.map(p=>({name:p.name.trim(),notes:p.notes,estimatedMinutes:Number(p.estimatedMinutes)||0,scheduledDays:mode==='template'?[]:workoutDays,exercises:p.items.map(ex=>({exerciseId:ex.exerciseId||null,name:ex.name.trim(),sets:Math.max(1,parseInt(ex.sets,10)||1),reps:Math.max(1,parseInt(ex.reps,10)||1),suggestedWeight:Math.max(0,Number(String(ex.weight).replace(',','.'))||0),restSeconds:Math.max(0,parseInt(ex.rest,10)||0),notes:ex.notes.trim(),videoUrl:normalizeVideoUrl(ex.videoUrl)}))}))
  function missingFields(mode) {
    const issues = []
    const add = (field, message) => issues.push({ field, message })
    if (mode==='workout' && !selectedStudent) add('student','Selecione o aluno que vai receber o treino.')
    if (mode==='workout' && selectedStudent && !workoutDays.length) {
      add('workout-days',availableDays.length
        ? 'Selecione pelo menos um dia para o treino.'
        : 'Peça ao aluno que informe os dias disponíveis antes de prescrever o treino.')
    }
    if (!workoutName.trim()) add('plan-name', mode==='template' ? 'Dê um nome ao template.' : 'Dê um nome ao treino.')
    if (!prescriptions.length) add('add-prescription','Adicione uma prescrição ao plano.')
    for (const [index,p] of prescriptions.entries()) {
      const label = p.name.trim() || `Prescrição ${index+1}`
      if (!p.name.trim()) add(`name-${p.localId}`,`Dê um nome à prescrição ${index+1}.`)
      if (!p.items.length) add(`add-${p.localId}`,`Adicione um exercício a “${label}”.`)
      for (const [position,ex] of p.items.entries()) {
        if (!ex.name.trim()) add(`exercise-${ex.id}`,`Informe o nome do exercício ${position+1} de “${label}”.`)
      }
    }
    return issues
  }
  const pending = validationMode ? missingFields(validationMode) : []
  function focusField(field) {
    const target = document.getElementById('plan-field-'+field)
    if (!target) return
    const editor=target.closest('.prescription-builder-card')
    if(editor?.hidden){
      setEditingPrescription(editor.dataset.prescription)
      requestAnimationFrame(()=>focusField(field))
      return
    }
    const item=target.closest('[data-exercise-editor]')
    if(item?.hidden){setEditingItem(item.dataset.exerciseEditor);requestAnimationFrame(()=>focusField(field));return}
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'center',inline:'nearest'})
  }
  function canSave(mode) {
    setValidationMode(mode)
    setSaveError('')
    const [first] = missingFields(mode)
    if (first) requestAnimationFrame(()=>focusField(first.field))
    return !first
  }
  function fieldProps(field) {
    const invalid = pending.some(issue=>issue.field===field)
    return {id:'plan-field-'+field,'aria-invalid':invalid||undefined,'aria-describedby':invalid?'plan-hint-'+field:undefined}
  }
  function fieldHint(field) {
    const issue = pending.find(item=>item.field===field)
    return issue && <small className="plan-field-hint" id={'plan-hint-'+field}>{issue.message}</small>
  }
  const save=async()=>{if(templateMode){await saveAsTemplate();return}if(!canSave('workout'))return;setBusy('workout');setSaveError('');try{const body={studentId:selectedStudent.id,templateId:loadedTemplateId||null,name:workoutName.trim(),description,notes,scheduledDays:workoutDays,prescriptions:mapped('workout')};await apiRequest(initialWorkoutId?`/workouts/${initialWorkoutId}`:'/workouts',{token,method:initialWorkoutId?'PATCH':'POST',body});await refreshBackend();feedback.success(initialWorkoutId?'Treino atualizado':'Treino prescrito',initialWorkoutId?'As alterações foram salvas.':'O plano foi enviado ao aluno.',{key:'workout-saved'});setPage('workouts')}catch(e){setSaveError(e.message)}finally{setBusy('')}}
  const saveAsTemplate=async()=>{if(!canSave('template'))return;setBusy('template');setSaveError('');try{const created=await apiRequest('/templates',{token,method:'POST',body:{name:workoutName.trim(),description,notes,prescriptions:mapped('template')}});await refreshBackend();if(created?.id){setLoadedTemplateId(created.id);setLoadedTemplateSnapshot(templateSnapshot(workoutName,description,notes,prescriptions))}feedback.success('Template salvo',`"${workoutName}" foi salvo com ${prescriptions.length} prescrições.`,{key:'template-saved'});if(templateMode)setPage('workouts')}catch(e){setSaveError(e.message)}finally{setBusy('')}}
  const showSaveAsTemplate=!templateMode&&(!loadedTemplateId||!loadedTemplateSnapshot||templateSnapshot(workoutName,description,notes,prescriptions)!==loadedTemplateSnapshot)


  const pickerTargetPrescription=prescriptions.find(p=>p.localId===pickerTargetId)||null
  if(syncing)return <div className="page-stack builder-page"><section className="panel empty-state"><Dumbbell size={34}/><h2>Atualizando dados...</h2></section></div>
  return <div className="page-stack builder-page"><button className="back-link" onClick={()=>setPage('workouts')}><ArrowLeft size={17}/> Voltar aos treinos</button><section className="page-heading"><span className="eyebrow">{templateMode?'Template de treino':initialWorkoutId?'Edição de treino':'Novo treino'}</span><h1>{templateMode?'Novo template':initialWorkoutId?'Editar plano de treino':'Montar plano de treino'}</h1><p>{templateMode?'O template representa o plano inteiro e mantém cada prescrição separada.':'Adicione quantas prescrições precisar. O treino não fica limitado a AB, ABC ou qualquer modelo fixo.'}</p></section>
    {!initialWorkoutId&&<div className="workouts-switch builder-mode-switch" role="tablist" aria-label="Tipo de criação">
      <button type="button" role="tab" aria-selected={!templateMode} className={!templateMode?'active':''} onClick={()=>switchBuilderMode(false)}><UserRound size={15}/> <span>Treino para aluno</span></button>
      <button type="button" role="tab" aria-selected={templateMode} className={templateMode?'active':''} onClick={()=>switchBuilderMode(true)}><ListChecks size={15}/> <span>Treino template</span></button>
    </div>}
    {prefilledSummary&&<div className="builder-prefill-banner" role="status"><span className="builder-prefill-icon" aria-hidden="true"><Check size={15}/></span><div><strong>{prefilledSummary.count===1?'1 exercício adicionado':`${prefilledSummary.count} exercícios adicionados`}</strong><span>{prefilledSummary.names.slice(0,2).join(', ')}{prefilledSummary.count>2?` e +${prefilledSummary.count-2}`:''} já {prefilledSummary.count===1?'está':'estão'} na primeira prescrição.</span></div><button type="button" className="text-btn" onClick={()=>{setEditingPrescription(prefilledSummary.prescriptionId);setEditingItem(prefilledSummary.firstId);requestAnimationFrame(()=>document.getElementById('item-chip-'+prefilledSummary.firstId)?.scrollIntoView({behavior:'smooth',block:'center'}))}}>Ver</button></div>}
    <div className="builder-layout"><div className="builder-main">
      <section className="panel form-panel"><h3>{templateMode?'Informações do template':'Informações do treino'}</h3><div className="form-grid">{!templateMode&&<label className="span-2 combo-field"><span>Aluno</span><div className="combo-box"><Search size={17}/><input {...fieldProps('student')} value={studentOpen?studentQuery:(selectedStudent?.name||'')} onFocus={()=>{setStudentQuery('');setStudentOpen(true)}} onChange={e=>{setStudentQuery(e.target.value);setStudentOpen(true)}} placeholder="Selecione o aluno"/>{studentOpen&&<div className="combo-menu">{matches.length?matches.map(st=><button type="button" key={st.id} onClick={()=>chooseStudent(st)}><Avatar initials={initialsOf(st.name)} size="xs"/><span><strong>{st.name}</strong><small>{st.email}</small></span></button>):<small>Nenhum aluno encontrado</small>}</div>}</div>{fieldHint('student')}</label>}{!templateMode&&<div className="span-2 prescription-days" role="group" aria-label="Dias do treino" tabIndex={-1} {...fieldProps('workout-days')}><strong>Dias do treino</strong><div className="weekday-picker readonly selectable-days">{dayLabels.map((d,i)=><button type="button" key={i} disabled={!availableDays.includes(i)} className={workoutDays.includes(i)?'active':''} onClick={()=>toggleWorkoutDay(i)}>{d}</button>)}</div><small>{selectedStudent?availableDays.length?`Disponibilidade de ${selectedStudent.name}: ${availableDays.map(i=>dayNames[i]).join(' · ')}`:'O aluno ainda não definiu disponibilidade.':'Selecione um aluno primeiro.'}</small>{fieldHint('workout-days')}</div>}<label className="span-2"><span>{templateMode?'Nome do template':'Nome do treino'}</span><input {...fieldProps('plan-name')} value={workoutName} onChange={e=>setWorkoutName(e.target.value)} placeholder="Ex.: Plano de hipertrofia"/>{fieldHint('plan-name')}</label><label className="span-2"><span>Descrição</span><textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="Objetivo e contexto do plano"/></label><label className="span-2"><span>Observações gerais</span><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Orientações gerais para o aluno"/></label>{!templateMode&&<label className="span-2"><span>Carregar template de treino</span><select value={loadedTemplateId} onChange={e=>applyTemplate(e.target.value)}><option value="">Selecione um template</option>{templates.map(t=>{const count=t.prescriptions?.length||1;return <option value={t.id} key={t.id}>{t.name} · {count} {count===1?'prescrição':'prescrições'}</option>})}</select></label>}</div></section>

      <div className="prescription-builder-head"><div><h2>Prescrições</h2><p>Ex.: A, B, C, Cardio, Mobilidade — você define livremente.</p></div><button type="button" className="secondary-btn" {...fieldProps('add-prescription')} onClick={addPrescription}><Plus size={17}/> Adicionar prescrição</button>{fieldHint('add-prescription')}</div>
      <div className="prescription-chips">{prescriptions.map(p=>{
        const label=p.name.trim()
        return <div className="prescription-chip" key={p.localId}>
          <button type="button" id={'prescription-chip-'+p.localId} aria-expanded={editingPrescription===p.localId}
            aria-controls={'prescription-editor-'+p.localId} onClick={()=>setEditingPrescription(editingPrescription===p.localId?null:p.localId)}>
            <span className={label?undefined:'prescription-placeholder'}>{label||'Sem nome'}</span><ChevronDown size={15} aria-hidden="true"/>
          </button>
        </div>
      })}</div>
      <div className="prescription-builder-list">{prescriptions.map(p=><section className="panel prescription-builder-card" id={'prescription-editor-'+p.localId} data-prescription={p.localId} hidden={editingPrescription!==p.localId} key={p.localId}><div className="panel-head"><div><h3>{p.name||'Sem nome'}</h3></div><div className="prescription-head-actions">
          <button type="button" aria-label="Duplicar prescrição" title="Duplicar prescrição" onClick={()=>duplicatePrescription(p)}><Copy size={17}/></button>
          <button type="button" className="remove-btn" aria-label="Remover prescrição" title="Remover prescrição" disabled={prescriptions.length===1} onClick={()=>removePrescription(p.localId)}><X size={17}/></button>
        </div></div>
        <div className="form-grid prescription-fields"><label><span>Nome</span><input {...fieldProps(`name-${p.localId}`)} value={p.name} onChange={e=>updatePrescription(p.localId,'name',e.target.value)} placeholder="Ex.: A — Peito"/>{fieldHint(`name-${p.localId}`)}</label><label><span>Tempo estimado (min)</span><input type="number" min="0" value={p.estimatedMinutes} onChange={e=>updatePrescription(p.localId,'estimatedMinutes',e.target.value)}/></label><label className="span-2"><span>Observações</span><textarea value={p.notes} onChange={e=>updatePrescription(p.localId,'notes',e.target.value)} placeholder="Orientações específicas desta prescrição"/></label></div>
        <div className="panel-head prescription-exercises-head"><div><h3>Exercícios</h3><p>{p.items.length} exercício(s)</p></div>
          <div className="builder-add-actions">
            <button type="button" className="secondary-btn compact" onClick={()=>{setPickerSelection([]);setPickerTargetId(p.localId)}}><BookOpen size={15}/> Escolher na biblioteca</button>
            <button type="button" className="secondary-btn compact" {...fieldProps(`add-${p.localId}`)} onClick={()=>addItem(p.localId)}><Plus size={15}/> Manual</button>
          </div>
        </div>{fieldHint(`add-${p.localId}`)}
        {p.items.length>0 && <div className="prescription-chips">{p.items.map(ex=><div className="prescription-chip" key={ex.id}>
          <button type="button" id={'item-chip-'+ex.id} aria-expanded={editingItem===ex.id} aria-controls={'item-editor-'+ex.id}
            onClick={()=>setEditingItem(editingItem===ex.id?null:ex.id)}><span className={ex.name.trim()?undefined:'prescription-placeholder'}>{ex.name.trim()||'Sem nome'}</span><ChevronDown size={15}/></button>
        </div>)}</div>}
        {p.items.map((ex,index)=><section className="exercise-editor" data-exercise-editor={ex.id} id={'item-editor-'+ex.id} hidden={editingItem!==ex.id} key={ex.id}>
          <div className="panel-head"><strong>Exercício {index+1}</strong><div className="prescription-head-actions">
            <button type="button" aria-label="Duplicar exercício" onClick={()=>duplicateItem(p.localId,ex)}><Copy size={17}/></button>
            <button type="button" className="remove-btn" aria-label="Remover exercício" onClick={()=>removeItem(p.localId,ex.id)}><X size={17}/></button>
          </div></div>
          <ExerciseNameField item={ex} token={token} library={personalLibrary} inputProps={fieldProps('exercise-'+ex.id)} hint={fieldHint('exercise-'+ex.id)}
            onName={name=>changeItem(p.localId,ex.id,{name,exerciseId:null})}
            onSelect={option=>changeItem(p.localId,ex.id,{name:option.name,exerciseId:option.source==='wger'?null:option.id,videoUrl:option.videoUrl||ex.videoUrl})}/>
          <div className="exercise-values">{[['sets','Séries',1],['reps','Repetições',1],['weight','Carga (kg)',0],['rest','Descanso (s)',0]].map(([key,label,min])=>
            <label key={key}>{label}<input type="number" min={min} step={key==='weight'?0.5:1} value={ex[key]} onChange={e=>changeItem(p.localId,ex.id,{[key]:e.target.value})}/></label>)}</div>
          <label>URL de vídeo<input value={ex.videoUrl} placeholder="Opcional" onChange={e=>changeItem(p.localId,ex.id,{videoUrl:e.target.value})}/></label>
          <label>Observações<textarea value={ex.notes} onChange={e=>changeItem(p.localId,ex.id,{notes:e.target.value})}/></label>
          <button type="button" className="secondary-btn" onClick={()=>{setEditingItem(null);requestAnimationFrame(()=>document.getElementById('item-chip-'+ex.id)?.focus())}}><Check size={16}/> Salvar exercício</button>
        </section>)}
        <button type="button" className="secondary-btn" onClick={()=>finishPrescription(p.localId)}><Check size={17}/> Salvar prescrição</button>
      </section>)}</div>
    </div><aside className="builder-side"><section className="panel summary-panel"><h3>Resumo do plano</h3>{!templateMode&&<div><span>Aluno</span><strong>{selectedStudent?.name||'—'}</strong></div>}<div><span>Prescrições</span><strong>{prescriptions.length}</strong></div><div><span>Exercícios</span><strong>{prescriptions.reduce((sum,p)=>sum+p.items.length,0)}</strong></div>{pending.length>0&&<section className="plan-pending"><strong>Falta preencher</strong><ul>{pending.map(({field,message})=><li key={field}><button type="button" onClick={()=>focusField(field)}>{message}</button></li>)}</ul></section>}{saveError&&<p className="app-error-banner plan-save-error" role="alert">{saveError}</p>}{showSaveAsTemplate&&<button className="secondary-btn full" disabled={Boolean(busy)} onClick={saveAsTemplate}>{busy==='template'?'Salvando template...':'Salvar treino como template'}</button>}<button className="primary-btn full" disabled={Boolean(busy)} onClick={save}>{templateMode?(busy==='template'?'Salvando...':'Salvar template de treino'):(busy==='workout'?'Salvando...':initialWorkoutId?'Salvar alterações':'Salvar e prescrever')} <Check size={17}/></button></section></aside></div>
    {pickerTargetId&&<div className="library-picker-overlay" role="dialog" aria-modal="true" aria-label="Escolher exercícios na biblioteca">
      <div className="library-picker-overlay-inner">
        <ExerciseLibrary
          pickerMode
          token={token}
          pickerTitle={pickerTargetPrescription?.name?.trim()||'Prescrição'}
          selection={pickerSelection}
          onToggleSelection={(ex,src)=>setPickerSelection(current=>toggleExerciseSelection(current,ex,src))}
          onRemoveSelection={key=>setPickerSelection(current=>removeExerciseSelection(current,key))}
          onClearSelection={()=>setPickerSelection([])}
          onCancelPicker={()=>{setPickerTargetId('');setPickerSelection([])}}
          onConfirmSelection={selectedItems=>addSelectedExercises(pickerTargetId,selectedItems)}
        />
      </div>
    </div>}
  </div>
}

function AppShell({ darkMode, onToggleTheme, nativeInvite, onDismissInvite, onShareInvite, onCopyInvite }) {
  const inviteToken = nativeInvite || new URLSearchParams(window.location.search).get('invite')
  const emptyBackend={invitations:[],students:[],workouts:[],availability:[],exercises:[],templates:[],progress:null,dashboard:null,publicTrainers:[]}
  const [token,setToken]=useState('')
  const [user,setUser]=useState(null)
  const [restoringSession,setRestoringSession]=useState(true)
  const [restoreError,setRestoreError]=useState(false)
  const [restoreAttempt,setRestoreAttempt]=useState(0)
  const sessionVersion=useRef(0)
  const [page,setPage]=useState('home')
  const [backend,setBackend]=useState(emptyBackend)
  const [backendError,setBackendError]=useState('')
  const [loadedScope,setLoadedScope]=useState('')
  const backendRequest=useRef(0)
  const [selectedStudentId,setSelectedStudentId]=useState('')
  const [selectedWorkoutId,setSelectedWorkoutId]=useState('')
  const [selectedTemplateId,setSelectedTemplateId]=useState('')
  const [selectedPrescriptionId,setSelectedPrescriptionId]=useState('')
  const [exerciseSelection,setExerciseSelection]=useState([])
  const [builderSeedExercises,setBuilderSeedExercises]=useState([])
  const [trainersInitialTab,setTrainersInitialTab]=useState('')
  useEffect(()=>{if(page!=='builder'&&builderSeedExercises.length)setBuilderSeedExercises([])},[page,builderSeedExercises.length])
  useEffect(()=>{if(page!=='trainers'&&trainersInitialTab)setTrainersInitialTab('')},[page,trainersInitialTab])

  const scopeFor=(sessionToken, account)=>JSON.stringify([sessionToken,account.id,account.role])
  const backendScope=token&&user?scopeFor(token,user):''
  const backendReady=loadedScope===backendScope
  const usesBackend=!['account','messages','reviews','library'].includes(page)
  const profile = user?.role === 'trainer' ? 'trainer' : 'student'

  const refreshBackend = async (nextToken = token, nextUser = user) => {
    if (!nextToken || !nextUser) return
    const request=++backendRequest.current
    const scope=scopeFor(nextToken,nextUser)
    setBackendError('')
    try {
      if (nextUser.role === 'trainer') {
        const [invitations, studentsData, workouts, exercises, templates, dashboard] = await Promise.all([
          apiRequest('/invitations',{token:nextToken}),
          apiRequest('/trainer/students',{token:nextToken}),
          apiRequest('/workouts',{token:nextToken}),
          apiRequest('/exercises',{token:nextToken}),
          apiRequest('/templates',{token:nextToken}),
          apiRequest('/trainer/dashboard',{token:nextToken}),
        ])
        if(request!==backendRequest.current)return
        setBackend({ invitations, students:studentsData, workouts, availability:[], exercises, templates, progress:null, dashboard, publicTrainers:[] })
      } else {
        const [invitations, availabilityData, workouts, progress, publicTrainers] = await Promise.all([
          apiRequest('/invitations',{token:nextToken}),
          apiRequest('/availability',{token:nextToken}),
          apiRequest('/workouts',{token:nextToken}),
          apiRequest('/progress/me',{token:nextToken}),
          apiRequest('/trainers/public',{token:nextToken}),
        ])
        if(request!==backendRequest.current)return
        setBackend({ invitations, students:[], workouts, availability:availabilityData.days || [], exercises:[], templates:[], progress, dashboard:null, publicTrainers })
      }
      setLoadedScope(scope)
    } catch (e) {
      if(request===backendRequest.current)setBackendError(e.message)
    }
  }

  useEffect(()=>{
    let cancelled=false
    const version=sessionVersion.current
    const current=()=>!cancelled&&version===sessionVersion.current
    const restore=async()=>{
      setRestoreError(false)
      const session=await readStoredSession()
      if(!current())return
      if(!session?.token){setRestoringSession(false);return}
      if(session.user){
        setToken(session.token);setUser(session.user)
        setPage(session.user.role==='trainer'?'dashboard':'home');setRestoringSession(false)
      }
      try{
        const {user:account}=await apiRequest('/me',{token:session.token})
        if(!current())return
        storeSession(session.token,account);setToken(session.token);setUser(account)
        if(session.user?.role!==account.role)setPage(account.role==='trainer'?'dashboard':'home')
        setRestoringSession(false)
      }catch(error){
        if(!current())return
        if(error.status===401||error.status===403){
          backendRequest.current++;storeSession('');setUser(null);setToken('');setRestoringSession(false)
        }else if(!session.user)setRestoreError(true)
      }
    }
    restore();return()=>{cancelled=true}
  },[restoreAttempt])

  useEffect(()=>{refreshBackend()},[token,user?.id,user?.role])

  useEffect(()=>{
    if(!token || !user) return
    const refresh=()=>refreshBackend()
    const onVisibility=()=>{if(document.visibilityState==='visible')refresh()}
    window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',onVisibility)
    return()=>{window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',onVisibility)}
  },[token,user?.id,user?.role])

  const handleLogin=(nextToken,nextUser)=>{
    const version=++sessionVersion.current
    setRestoringSession(false)
    backendRequest.current+=1;setLoadedScope('');setBackendError('')
    storeSession(nextToken,nextUser);setToken(nextToken);setUser(nextUser);setBackend(emptyBackend)
    setPage(nextUser.role==='trainer'?'dashboard':'home')
    apiRequest('/me',{token:nextToken}).then(data=>{
      if(version===sessionVersion.current&&data?.user){
        storeSession(nextToken,data.user)
        setUser(data.user)
        setPage(data.user.role==='trainer'?'dashboard':'home')
        refreshBackend(nextToken,data.user)
      }
    }).catch(()=>{})
  }

  const handleUserChange=nextUser=>{
    sessionVersion.current++;storeSession(token,nextUser)
    if(nextUser.role!==user.role){
      setLoadedScope('');setBackend(emptyBackend)
    }
    setUser(nextUser);setSelectedStudentId('');setSelectedWorkoutId('');setSelectedPrescriptionId('');setSelectedTemplateId('');setExerciseSelection([]);setBuilderSeedExercises([])
    setPage(nextUser.role==='trainer'?'dashboard':'home')
    refreshBackend(token,nextUser)
  }

  const openStudent=id=>{setSelectedStudentId(id);setPage('studentDetail')}
  const openWorkout=(id,prescriptionId='')=>{setSelectedWorkoutId(id);setSelectedPrescriptionId(prescriptionId);setPage('workout')}
  const openBuilder=(templateId='')=>{setSelectedTemplateId(templateId);setSelectedWorkoutId('');setBuilderSeedExercises([]);setPage('builder')}
  const editWorkout=id=>{setSelectedTemplateId('');setSelectedWorkoutId(id);setBuilderSeedExercises([]);setPage('builder')}
  const useSelectionInWorkout=items=>{if(!items.length)return;setSelectedTemplateId('');setSelectedWorkoutId('');setBuilderSeedExercises(items);setExerciseSelection([]);setPage('builder')}

  const logout=()=>{
    sessionVersion.current++
    const currentToken=token
    backendRequest.current+=1;setLoadedScope('');setBackendError('')
    storeSession('');setToken('');setUser(null);setBackend(emptyBackend)
    setSelectedStudentId('');setSelectedWorkoutId('');setSelectedPrescriptionId('');setSelectedTemplateId('');setExerciseSelection([]);setBuilderSeedExercises([]);setPage('home')
    if(currentToken)apiRequest('/auth/logout',{token:currentToken,method:'POST'}).catch(()=>{})
  }

  if(inviteToken)return <InviteOnboarding key={inviteToken} inviteToken={inviteToken} onComplete={handleLogin} onDismissInvite={onDismissInvite}/>
  if(restoringSession)return <div className="auth-screen session-restore-screen"><div className="session-restore-card"><Logo/><span className="eyebrow">Atlas</span>{restoreError?<><p>Não foi possível conectar ao Atlas.</p><button className="auth-primary auth-submit" onClick={()=>setRestoreAttempt(n=>n+1)}>Tentar novamente</button></>:<LoadingStatus>Restaurando sua sessão…</LoadingStatus>}</div></div>
  if(!token||!user)return <AuthScreen onEnter={handleLogin}/>

  let content
  if(page==='account'){
    content=<AccountPage darkMode={darkMode} onToggleTheme={onToggleTheme} user={user} token={token} onUserChange={handleUserChange} onLogout={logout}/>
  }else if(profile==='student'){
    content=page==='home'?<StudentHome setPage={setPage} token={token} user={user} backend={backend} refreshBackend={refreshBackend} onOpenWorkout={openWorkout} onFindTrainers={()=>{setTrainersInitialTab('discover');setPage('trainers')}}/>:
      page==='trainers'?<PublicTrainers setPage={setPage} token={token} backend={backend} refreshBackend={refreshBackend} initialTab={trainersInitialTab}/>:
      page==='workout'?<WorkoutExecution setPage={setPage} token={token} workout={backend.workouts.find(w=>w.id===selectedWorkoutId)||null} initialPrescriptionId={selectedPrescriptionId} refreshBackend={refreshBackend}/>:
      page==='history'?<StudentHistory backend={backend}/>:
      page==='progress'?<StudentProgress backend={backend}/>:
      <Messages token={token} backend={backend}/>
  }else{
    content=page==='dashboard'?<TrainerDashboard setPage={setPage} user={user} token={token} backend={backend} onOpenStudent={openStudent}/>:
      page==='students'?<Students setPage={setPage} token={token} backend={backend} refreshBackend={refreshBackend} onOpenStudent={openStudent} onShareInvite={onShareInvite} onCopyInvite={onCopyInvite}/>:
      page==='studentDetail'?<StudentDetail setPage={setPage} backend={backend} studentId={selectedStudentId} token={token} refreshBackend={refreshBackend}/>:
      page==='library'?<ExerciseLibrary setPage={setPage} token={token} selection={exerciseSelection} onToggleSelection={(ex,src)=>setExerciseSelection(current=>toggleExerciseSelection(current,ex,src))} onRemoveSelection={key=>setExerciseSelection(current=>removeExerciseSelection(current,key))} onClearSelection={()=>setExerciseSelection([])} onConfirmSelection={useSelectionInWorkout}/>:
      page==='workouts'?<Workouts setPage={setPage} backend={backend} token={token} refreshBackend={refreshBackend} onOpenBuilder={openBuilder} onEditWorkout={editWorkout}/>:
      page==='reviews'?<TrainerReviews token={token}/>:
      page==='templateBuilder'?<TemplateBuilder setPage={setPage} token={token} backend={backend} refreshBackend={refreshBackend}/>:
      page==='builder'?<WorkoutBuilder setPage={setPage} token={token} backend={backend} refreshBackend={refreshBackend} initialTemplateId={selectedTemplateId} initialWorkoutId={selectedWorkoutId} initialExercises={builderSeedExercises}/>:
      <Messages trainer token={token} backend={backend}/>
  }

  const immersiveWorkout=profile==='student'&&page==='workout'
  return <div className={`app-shell ${immersiveWorkout?'workout-immersive-shell':''}`}>
    {!immersiveWorkout&&<Topbar profile={profile} page={page} setPage={setPage} user={user} token={token} onUserChange={handleUserChange} onGoHome={()=>setPage(profile==='trainer'?'dashboard':'home')} onOpenReviews={()=>setPage('reviews')} onOpenAccount={()=>setPage('account')}/>}
    {!immersiveWorkout&&<SideNav profile={profile} page={page} setPage={setPage}/>}
    <main key={page} className={immersiveWorkout?'app-main workout-immersive-main':'app-main'}>{usesBackend&&!backendReady
      ? backendError
        ? <section className="panel loading-retry">
          <div className="app-error-banner" role="alert">{backendError}</div>
          <button className="secondary-btn" onClick={()=>refreshBackend()}>Tentar novamente</button>
        </section>
        : <LoadingStatus variant="dashboard">Carregando seus dados…</LoadingStatus>
      : <>{usesBackend&&backendError&&<div className="app-error-banner" role="alert">{backendError}</div>}{content}</>}</main>
    {!immersiveWorkout&&<BottomNav profile={profile} page={page} setPage={setPage} onCreateWorkout={()=>openBuilder('')} onCreateTemplate={()=>setPage('templateBuilder')}/>}
  </div>
}

export default function App({ onThemeChange, ...props }) {
  const [darkMode,setDarkMode]=useState(()=>{
    try { return localStorage.getItem('atlas.theme')==='dark' } catch { return false }
  })
  useLayoutEffect(()=>{
    const theme=darkMode ? 'dark' : 'light'
    document.documentElement.dataset.theme=theme
    try { localStorage.setItem('atlas.theme',theme) } catch {}
    onThemeChange?.(darkMode)
  },[darkMode,onThemeChange])
  return <FeedbackProvider><AppShell {...props} darkMode={darkMode} onToggleTheme={()=>setDarkMode(value=>!value)}/></FeedbackProvider>
}
