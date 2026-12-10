import React, { useEffect, useState } from 'react'
import { CalendarDays, Dumbbell, ListChecks, Pencil, Plus, Search, UserRound, X } from 'lucide-react'
import { apiRequest } from '../lib/api.js'
import { workoutPrescriptions } from '../lib/prescriptions.js'
import { useActionError, useFeedback } from '../ui/FeedbackProvider.jsx'
import LoadingStatus from '../ui/LoadingStatus.jsx'
import { Badge } from '../ui/StatCards.jsx'

export function Workouts({ setPage, token, backend, onOpenBuilder, onEditWorkout }) {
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
