import { AnalyticsErrorBoundary } from './AnalyticsErrorBoundary.jsx'
import React,{useState,useEffect} from 'react'
import { apiRequest } from '../lib/api.js'
import { Assessments } from './Assessments.jsx'
import { Goals } from './Goals.jsx'
import './analytics.css'

function ProgressRecordsContent({token,studentId,userId}){
  const [tab,setTab]=useState('assessments')
  const [trainers,setTrainers]=useState([])
  const [shareError,setShareError]=useState('')
  useEffect(()=>{
    if(studentId)return
    let live=true
    setTrainers([]);setShareError('')
    apiRequest('/trainers/linked',{token}).then(r=>{if(live)setTrainers(r)}).catch(()=>{if(live)setShareError('Não foi possível carregar seus professores. Registros privados continuam disponíveis.')})
    return ()=>{live=false}
  },[token,studentId])
  return <div className="page-stack analytics"><div className="analytics-period" role="group" aria-label="Registros de evolução"><button aria-pressed={tab==='assessments'} className={tab==='assessments'?'selected':''} onClick={()=>setTab('assessments')}>Avaliações</button><button aria-pressed={tab==='goals'} className={tab==='goals'?'selected':''} onClick={()=>setTab('goals')}>Metas</button></div>{shareError&&<p className="analytics-help" role="status">{shareError}</p>}{tab==='assessments'?<Assessments token={token} studentId={studentId} trainers={trainers}/>:<Goals token={token} studentId={studentId} userId={userId} trainers={trainers}/>}</div>
}

export function ProgressRecords(props){return <AnalyticsErrorBoundary key={props.studentId||'self'}><ProgressRecordsContent {...props}/></AnalyticsErrorBoundary>}
