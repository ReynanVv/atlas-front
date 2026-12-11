import { AnalyticsErrorBoundary } from './AnalyticsErrorBoundary.jsx'
import React,{useState} from 'react'
import { ChevronRight,TrendingUp } from 'lucide-react'
import { useAnalytics } from './useAnalytics.js'
import { AnalyticsState,Metric,PeriodFilter } from './AnalyticsPrimitives.jsx'
import { metric,dateLabel } from './format.js'
import './analytics.css'

function TrainerAnalyticsContent({token,onOpenStudent}){
  const [days,setDays]=useState(30)
  const [filter,setFilter]=useState('all')
  const {data,loading,error,retry}=useAnalytics(token,'/trainer/analytics',days)
  const students=data?.students||[]
  const attention=s=>s.summary.planned>0&&s.summary.sessions===0||s.summary.adherence!=null&&s.summary.adherence<60||s.alerts.some(a=>a.type==='plateau')
  const rates=students.filter(s=>s.summary.adherence!=null)
  const eligible=students.filter(s=>s.summary.comparable>0)
  const rows=students.filter(s=>filter==='all'||(filter==='attention'?attention(s):s.summary.progressing>0)).sort((a,b)=>Number(attention(b))-Number(attention(a))||a.name.localeCompare(b.name,'pt-BR'))
  return <section className="panel analytics analytics-section">
    <div className="panel-head"><div><h3>Central de acompanhamento</h3><p>Compare cada aluno com seu próprio desempenho.</p></div><TrendingUp size={20}/></div>
    <PeriodFilter days={days} setDays={setDays}/>
    <AnalyticsState loading={loading} error={error} retry={retry}/>
    {data&&<>
      <div className="analytics-metrics compact"><Metric label="Alunos vinculados" value={students.length}/><Metric label="Adesão média estimada" value={rates.length?metric(rates.reduce((n,s)=>n+s.summary.adherence,0)/rates.length,'%'):'—'}/><Metric label="Com progressão" value={eligible.length?students.filter(s=>s.summary.progressing>0).length+'/'+eligible.length:'—'} detail="Alunos com dados comparáveis"/><Metric label="Para revisar" value={students.filter(attention).length}/></div>
      <div className="analytics-period" role="group" aria-label="Filtrar alunos">{[['all','Todos'],['attention','Atenção'],['progress','Evoluindo']].map(([k,v])=><button key={k} aria-pressed={filter===k} className={filter===k?'selected':''} onClick={()=>setFilter(k)}>{v}</button>)}</div>
      {rows.length?rows.map(st=><button className="analytics-student" key={st.id} onClick={()=>onOpenStudent(st.id)}><div><strong>{st.name}</strong><small>{st.summary.sessions} sessões · Adesão {metric(st.summary.adherence,'%')}</small><small>Último no período: {dateLabel(st.summary.lastCompletedAt)}</small></div><div className="analytics-student-status"><strong>{st.summary.progressing} exercícios em evolução</strong><small>{attention(st)?'Revisar acompanhamento':st.summary.comparable===0?'Dados insuficientes':'Acompanhamento ativo'}</small></div><ChevronRight size={18}/></button>):<p className="analytics-empty">Nenhum aluno neste filtro.</p>}
      <p className="analytics-help">Adesão aproximada pela agenda atual. Atenção: menos de 60% de adesão, nenhuma sessão planejada realizada ou possível estabilidade em cinco sessões. Verifique contexto antes de agir.</p>
    </>}
  </section>
}

export function TrainerAnalytics(props){return <AnalyticsErrorBoundary key={props.studentId||'self'}><TrainerAnalyticsContent {...props}/></AnalyticsErrorBoundary>}
