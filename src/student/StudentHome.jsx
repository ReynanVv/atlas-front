import React, { useEffect, useState } from 'react'
import { AlertCircle, CalendarDays, Check, ChevronRight, Clock3, Flame, History, Play, Trophy, UserPlus, X } from 'lucide-react'
import { apiRequest } from '../lib/api.js'
import { initialsOf } from '../lib/format.js'
import { currentPrescription, prescriptionCandidates, workoutPrescriptions } from '../lib/prescriptions.js'
import { useActionError, useFeedback } from '../ui/FeedbackProvider.jsx'
import { Avatar } from '../ui/Brand.jsx'
import { Badge } from '../ui/StatCards.jsx'

export function StudentHome({ setPage, token, user, backend, refreshBackend, onOpenWorkout, onFindTrainers }) {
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
