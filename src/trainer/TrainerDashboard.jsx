import React, { useState } from 'react'
import { Activity, Bell, ChevronRight, ListChecks, Plus, UsersRound } from 'lucide-react'
import { apiRequest } from '../lib/api.js'
import { initialsOf } from '../lib/format.js'
import { useActionError, useFeedback } from '../ui/FeedbackProvider.jsx'
import { Avatar } from '../ui/Brand.jsx'
import { Badge, StatCard } from '../ui/StatCards.jsx'

export function TrainerDashboard({ setPage, user, token, backend, onOpenStudent }) {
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
