import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Bell, ChevronDown, ChevronLeft, CirclePlus, Menu, Settings, Star, UserRound, UsersRound } from 'lucide-react'
import { apiRequest } from '../lib/api.js'
import { initialsOf } from '../lib/format.js'
import { Logo, Avatar } from '../ui/Brand.jsx'

export function Topbar({ profile, page, setPage, user, token, onUserChange, onGoHome, onOpenReviews, onOpenAccount }) {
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
