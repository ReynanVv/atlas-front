import React from 'react'
import { RefreshCw } from 'lucide-react'
import LoadingStatus from '../ui/LoadingStatus.jsx'
import { metric,dateLabel } from './format.js'

export function PeriodFilter({days,setDays}){
  return <div className="analytics-period" role="group" aria-label="Período de análise">{[7,30,90,180].map(d=><button type="button" key={d} aria-pressed={d===days} className={days===d?'selected':''} onClick={()=>setDays(d)}>{d} dias</button>)}</div>
}
export function AnalyticsState({loading,error,retry}){
  if(loading)return <LoadingStatus variant="list" className="panel analytics-loading">Calculando métricas…</LoadingStatus>
  if(error)return <section className="panel analytics-empty" role="alert"><strong>Não foi possível carregar a evolução.</strong><p>{error}</p><button className="secondary-btn" onClick={retry}><RefreshCw size={16}/> Tentar novamente</button></section>
  return null
}
export function Metric({label,value,detail}){
  return <div className="analytics-metric"><span>{label}</span><strong>{value}</strong>{detail&&<small>{detail}</small>}</div>
}
export function TrendChart({points,field,unit,label}){
  const values=points.filter(p=>p[field]!=null&&Number.isFinite(Number(p[field])))
  if(!values.length)return <div className="analytics-empty">Ainda não há registros para esta métrica.</div>
  const nums=values.map(p=>Number(p[field])),lo=Math.min(...nums),hi=Math.max(...nums),span=Math.max(hi-lo,hi*.1,1)
  const bottom=lo===hi?Math.max(0,lo-span/2):lo
  const top=lo===hi?bottom+span:hi
  const x=i=>values.length===1?180:44+i*300/(values.length-1)
  const y=v=>126-(v-bottom)/Math.max(top-bottom,1)*104
  return <div className="analytics-chart"><svg viewBox="0 0 360 155" role="img" aria-label={label+'; '+metric(nums[0],unit)+' a '+metric(nums.at(-1),unit)}>
    {[0,.5,1].map(t=><g key={t}><line x1="44" x2="344" y1={126-t*104} y2={126-t*104} className="analytics-gridline"/><text x="38" y={130-t*104} textAnchor="end">{metric(bottom+t*(top-bottom))}</text></g>)}
    {values.length>1&&<polyline points={nums.map((v,i)=>x(i)+','+y(v)).join(' ')} fill="none" className="analytics-line" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>}
    {nums.map((v,i)=><circle key={values[i].sessionId||i} cx={x(i)} cy={y(v)} r={values.length>25?2:3.5} className="analytics-dot"><title>{dateLabel(values[i].date||values[i].week)}: {metric(v,unit)}</title></circle>)}
    <text x="44" y="149">{dateLabel(values[0].date||values[0].week)}</text>{values.length>1&&<text x="344" y="149" textAnchor="end">{dateLabel(values.at(-1).date||values.at(-1).week)}</text>}
  </svg><small>{label} · {unit||'registros'} · {values.length} pontos</small></div>
}
