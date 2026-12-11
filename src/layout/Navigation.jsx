import React, { useEffect, useState } from 'react'
import { BarChart3, BookOpen, ChevronRight, Dumbbell, History, Home, LineChart, ListChecks, MessageCircle, Plus, Settings, Star, UserPlus, UsersRound, X } from 'lucide-react'

export function SideNav({ profile, page, setPage }) {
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

export function BottomNav({ profile, page, setPage, onCreateWorkout, onCreateTemplate }) {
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
