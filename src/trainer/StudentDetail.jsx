import React, { useEffect, useState } from 'react'
import { Activity, ArrowLeft, CalendarDays, Check, Dumbbell, LineChart, MessageCircle, Plus, Share2, Trophy, Download, UserMinus, UsersRound, X } from 'lucide-react'
import { apiRequest } from '../lib/api.js'
import { initialsOf } from '../lib/format.js'
import { useActionError, useFeedback } from '../ui/FeedbackProvider.jsx'
import LoadingStatus from '../ui/LoadingStatus.jsx'
import { Avatar } from '../ui/Brand.jsx'
import { Badge, StatCard } from '../ui/StatCards.jsx'

export function StudentDetail({ setPage, backend, studentId, token, refreshBackend }) {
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
