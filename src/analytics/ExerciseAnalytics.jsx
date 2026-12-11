import React,{useState} from 'react'
import { Dumbbell,TrendingUp,Trophy } from 'lucide-react'
import { Metric,TrendChart } from './AnalyticsPrimitives.jsx'
import { metric,signed,dateLabel } from './format.js'

const tabs=[['weight','Carga (kg)'],['reps','Repetições'],['volume','Volume'],['estimated1RM','1RM estimado']]
export function ExerciseAnalytics({exercises}){
  const [selected,setSelected]=useState('')
  const [field,setField]=useState('weight')
  const [expanded,setExpanded]=useState(false)
  const exercise=exercises.find(e=>e.id===selected)||exercises[0]
  if(!exercise)return <section className="panel analytics-empty"><Dumbbell size={25}/><strong>Seu histórico começa no próximo treino</strong><p>As séries concluídas aparecerão aqui.</p></section>
  const e=exercise, latest=e.points.at(-1)
  const label=tabs.find(t=>t[0]===field)[1]
  const unit=field==='reps'?' reps':field==='volume'?' kg·rep':' kg'
  const points=field==='weight'?e.points.flatMap(p=>{
    const matches=p.sets.filter(s=>s.reps===e.latestReps)
    return matches.length?[{...p,weight:Math.max(...matches.map(s=>s.weight))}]:[]
  }):field==='reps'?e.points.flatMap(p=>{
    const matches=p.sets.filter(s=>s.weight===e.latestWeight)
    return matches.length?[{...p,reps:Math.max(...matches.map(s=>s.reps))}]:[]
  }):e.points
  const history=expanded?[...e.points].reverse():[...e.points].reverse().slice(0,4)
  return <section className="panel analytics-section">
    <div className="panel-head"><div><h3>Desempenho por exercício</h3><p>Compare o aluno com seu próprio histórico.</p></div><TrendingUp size={20}/></div>
    <label className="analytics-field">Exercício<select value={e.id} onChange={ev=>{setSelected(ev.target.value);setExpanded(false)}}>{exercises.map(x=><option key={x.id} value={x.id}>{x.name}{x.manual?' (registro individual)':''}</option>)}</select></label>
    <div className="analytics-metrics compact"><Metric label="Última carga" value={metric(e.latestWeight,' kg')} detail={metric(e.latestReps,' reps')}/><Metric label="Progressão de carga" value={signed(e.progression)} detail={'Para '+e.latestReps+' reps'}/><Metric label="Melhor carga" value={metric(e.recordWeight,' kg')} detail="Histórico registrado"/><Metric label="Recordes" value={e.recordCount} detail="Novas marcas no período"/></div>
    <div className="analytics-period chart-tabs" role="group" aria-label="Métrica do exercício">{tabs.map(([key,title])=><button key={key} aria-pressed={key===field} className={key===field?'selected':''} onClick={()=>setField(key)}>{title}</button>)}</div>
    <TrendChart points={points} field={field} unit={unit} label={field==='weight'?'Carga para '+e.latestReps+' reps':field==='reps'?'Repetições com '+metric(e.latestWeight,' kg'):label}/>
    {field==='estimated1RM'&&<p className="analytics-help">Estimativa de Epley com séries de 1–10 repetições; não é uma carga recomendada para teste.</p>}
    {e.manual&&<p className="analytics-help">Exercício sem ID de catálogo: comparação limitada a esta prescrição.</p>}
    <div className="analytics-inline"><Trophy size={17}/><span>Variação de repetições na mesma carga: <strong>{signed(e.repetitionChange,' reps')}</strong></span></div>
    <h4>Última sessão · prescrito × realizado</h4>
    <div className="analytics-set-list">{latest.sets.map((s,i)=><div key={i} className="analytics-set-row"><span>Série {s.number}</span><div><small>Prescrito</small><strong>{metric(s.targetWeight,' kg')} × {s.targetReps}</strong></div><div><small>Realizado</small><strong>{metric(s.weight,' kg')} × {s.reps}</strong></div></div>)}</div>
    <h4>Histórico de séries</h4>
    <div className="analytics-history">{history.map(p=><details key={p.sessionId}><summary>{dateLabel(p.date)} <span>{metric(p.weight,' kg')} × {p.reps}</span></summary><div>{p.sets.map((s,i)=><p key={i}>Série {s.number} · {metric(s.weight,' kg')} × {s.reps}{s.notes?' · '+s.notes:''}</p>)}</div></details>)}</div>
    {e.points.length>4&&<button type="button" className="secondary-btn" onClick={()=>setExpanded(x=>!x)}>{expanded?'Mostrar menos':'Ver histórico completo'}</button>}
  </section>
}
