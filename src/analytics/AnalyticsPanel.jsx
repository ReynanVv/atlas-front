import { AnalyticsErrorBoundary } from './AnalyticsErrorBoundary.jsx'
import React,{useState} from 'react'
import { Activity,CalendarDays,Dumbbell,MessageCircle,TrendingUp,Download } from 'lucide-react'
import { useAnalytics } from './useAnalytics.js'
import { AnalyticsState,Metric,PeriodFilter,TrendChart } from './AnalyticsPrimitives.jsx'
import { ExerciseAnalytics } from './ExerciseAnalytics.jsx'
import { MuscleMap } from './MuscleMap.jsx'
import { TrainingCalendar } from './Calendar.jsx'
import { metric,dateLabel,FEELING,LOAD,downloadAnalytics } from './format.js'
import './analytics.css'

function AnalyticsPanelContent({token,studentId,studentName,gender='neutral',historyOnly=false}){
  const [days,setDays]=useState(30)
  const [limit,setLimit]=useState(10)
  const path=studentId?'/trainer/students/'+studentId+'/analytics':'/analytics/me'
  const {data,loading,error,retry}=useAnalytics(token,path,days)
  const s=data?.summary
  const records=data?.sessions||[]
  return <div className="analytics page-stack">
    <div className="analytics-toolbar"><PeriodFilter days={days} setDays={setDays}/>{studentId&&data&&!historyOnly&&<button className="secondary-btn" onClick={()=>downloadAnalytics(data,studentName)}><Download size={16}/> CSV de séries</button>}</div>
    <AnalyticsState loading={loading} error={error} retry={retry}/>
    {data&&!historyOnly&&<>
      <section className="panel analytics-section"><div className="panel-head"><div><h3>{studentId?'Resumo do aluno':'Seu progresso'}</h3><p>Últimos {days} dias · sessões concluídas</p></div><Activity size={20}/></div>
        <div className="analytics-metrics"><Metric label="Sessões concluídas" value={s.sessions} detail={s.trainingDays+' dias · '+(s.weeksConsecutive||0)+' sem. consecutivas'}/><Metric label="Adesão estimada" value={metric(s.adherence,'%')} detail={s.planned?s.fulfilled+' de '+s.planned+' planejadas':'Sem agenda comparável'}/><Metric label="Exercícios em evolução" value={s.progressing} detail={s.comparable+' comparáveis'}/><Metric label="Novas marcas" value={s.records} detail="No período"/><Metric label="Volume total" value={metric(s.volume,' kg·rep')} detail={s.sets+' séries realizadas'}/><Metric label="Duração média" value={metric(s.averageMinutes,' min')} detail="Tempo decorrido"/><Metric label="Meta de repetições" value={metric(s.repCompliance,'%')} detail="Séries que atingiram a meta"/><Metric label="Meta de carga" value={metric(s.weightCompliance,'%')} detail="Séries com carga prescrita > 0"/></div>
        <p className="analytics-help">Adesão estimada com base na agenda atual, sem contar hoje. Não há histórico de cancelamentos e mudanças de agenda.</p>
      </section>
      <ExerciseAnalytics exercises={data.exercises}/>
      <div className="analytics-two">
        <section className="panel analytics-section"><div className="panel-head"><div><h3>Consistência</h3><p>Dia com pelo menos uma sessão concluída.</p></div><CalendarDays size={20}/></div><TrainingCalendar calendar={data.calendar}/><small className="analytics-help">{s.trainingDays} dias ativos no período</small></section>
        <section className="panel analytics-section"><div className="panel-head"><div><h3>Volume semanal</h3><p>Soma de carga × repetições realizadas.</p></div><Activity size={20}/></div><TrendChart points={data.weekly} field="volume" unit=" kg·rep" label="Volume por semana"/></section>
      </div>
      <section className="panel analytics-section"><div className="panel-head"><div><h3>Distribuição muscular</h3><p>Séries associadas aos músculos do catálogo.</p></div><Dumbbell size={20}/></div><MuscleMap muscles={data.muscles} gender={gender}/>{data.muscles.length?<><div className="analytics-legend"><span>Primário</span><span>Secundário</span></div>{data.muscles.map(m=><div className="analytics-muscle" key={m.name}><strong>{m.name}</strong><div className="analytics-muscle-bar"><i style={{width:100*m.primary/Math.max(1,...data.muscles.map(x=>x.primary+x.secondary))+'%'}}/><b style={{width:100*m.secondary/Math.max(1,...data.muscles.map(x=>x.primary+x.secondary))+'%'}}/></div><small>{m.primary} + {m.secondary}</small></div>)}<p className="analytics-help">Uma série pode envolver vários músculos. Exercícios sem classificação não entram neste gráfico.</p></>:<p className="analytics-muscle-empty">Nenhuma série com músculos classificados neste período.</p>}</section>
      {studentId&&data.alerts.length>0&&<section className="panel analytics-section"><div className="panel-head"><div><h3>Pontos para revisar</h3><p>Indícios, não recomendações automáticas de carga.</p></div><TrendingUp size={20}/></div>{data.alerts.map((a,i)=><div className="analytics-alert" key={i}><strong>{a.exercise}</strong><span>{a.type==='plateau'?'Mesma melhor carga e repetições nas últimas cinco sessões.':'Meta de carga e repetições atingida nas últimas três sessões. Avalie técnica e feedback antes de ajustar.'}</span></div>)}</section>}
    </>}
    {data&&<section className="panel analytics-section"><div className="panel-head"><div><h3>{historyOnly?'Histórico de sessões':'Sessões e feedback'}</h3><p>Registros concluídos no período.</p></div><MessageCircle size={20}/></div>{records.length?records.slice(0,limit).map(r=><div key={r.id} className="analytics-session"><div><strong>{r.workoutName}</strong><small>{dateLabel(r.completedAt)}{r.startedAt?' · '+metric(Math.max(0,(new Date(r.completedAt)-new Date(r.startedAt))/60000),' min'):''}</small></div>{(r.feeling||r.loadFeedback)&&<span>{[FEELING[r.feeling],LOAD[r.loadFeedback]].filter(Boolean).join(' · ')}</span>}{r.notes&&<p>{r.notes}</p>}</div>):<p className="analytics-empty">Nenhuma sessão concluída neste período.</p>}{records.length>limit&&<button className="secondary-btn" onClick={()=>setLimit(n=>n+10)}>Ver mais sessões</button>}</section>}
  </div>
}

export function AnalyticsPanel(props){return <AnalyticsErrorBoundary key={props.studentId||'self'}><AnalyticsPanelContent {...props}/></AnalyticsErrorBoundary>}
