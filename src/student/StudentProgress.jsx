import React,{useState} from 'react'
import { AnalyticsPanel } from '../analytics/AnalyticsPanel.jsx'
import { ProgressRecords } from '../analytics/ProgressRecords.jsx'
export function StudentProgress({token,userId,gender}){
  const [tab,setTab]=useState('performance')
  return <div className="page-stack analytics"><section className="page-heading"><span className="eyebrow">Evolução</span><h1>Seu progresso</h1><p>Acompanhe suas marcas, frequência e desempenho em cada exercício.</p></section><div className="detail-tabs"><button className={tab==='performance'?'active':''} onClick={()=>setTab('performance')}>Desempenho</button><button className={tab==='records'?'active':''} onClick={()=>setTab('records')}>Avaliações e metas</button></div>{tab==='performance'?<AnalyticsPanel token={token} gender={gender}/>:<ProgressRecords token={token} userId={userId}/>}</div>
}
