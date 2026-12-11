import React,{useState} from 'react'
import { Plus,Target } from 'lucide-react'
import { apiRequest } from '../lib/api.js'
import { useAnalytics } from './useAnalytics.js'
import { AnalyticsState } from './AnalyticsPrimitives.jsx'
import { ShareSelect,ShareControl,RemoveControl } from './RecordControls.jsx'
import { dateLabel } from './format.js'

export function Goals({token,studentId,trainers,userId}){
  const path=studentId?'/trainer/students/'+studentId+'/goals':'/progress/goals'
  const {data,loading,error,retry}=useAnalytics(token,path,30)
  const [form,setForm]=useState(false),[values,setValues]=useState({title:'',target:'',dueOn:'',trainerId:''})
  const [busy,setBusy]=useState(''),[actionError,setActionError]=useState(''),[confirm,setConfirm]=useState('')
  const update=(key,value)=>setValues(v=>({...v,[key]:value}))
  const action=async(id,request,after)=>{
    setBusy(id);setActionError('')
    try{await request();setConfirm('');after?.();retry()}catch(e){setActionError(e.message)}finally{setBusy('')}
  }
  const create=e=>{e.preventDefault();action('create',()=>apiRequest(path,{token,method:'POST',body:values}),()=>{setForm(false);setValues({title:'',target:'',dueOn:'',trainerId:''})})}
  const goals=Array.isArray(data)?data:[]
  return <section className="panel analytics analytics-section">
    <div className="panel-head"><div><h3>Metas individuais</h3><p>Defina alvos realistas e marque a conclusão em conjunto com o acompanhamento.</p></div><Target size={20}/></div>
    {!form&&<button className="primary-btn" onClick={()=>setForm(true)}><Plus size={16}/> Nova meta</button>}
    {form&&<form className="analytics-section" onSubmit={create}><label className="analytics-field">Título<input required maxLength={120} value={values.title} onChange={e=>update('title',e.target.value)} placeholder="Ex.: Supino reto"/></label><label className="analytics-field">Objetivo mensurável<input required maxLength={240} value={values.target} onChange={e=>update('target',e.target.value)} placeholder="Ex.: 45 kg × 10 repetições"/></label><label className="analytics-field">Prazo opcional<input type="date" value={values.dueOn} onChange={e=>update('dueOn',e.target.value)}/></label>{!studentId&&<ShareSelect value={values.trainerId} onChange={id=>update('trainerId',id)} trainers={trainers}/>}<div className="analytics-actions"><button type="button" className="secondary-btn" disabled={busy==='create'} onClick={()=>setForm(false)}>Cancelar</button><button type="submit" className="primary-btn" disabled={busy==='create'}>{busy==='create'?'Salvando…':'Salvar meta'}</button></div></form>}
    {actionError&&<div className="app-error-banner" role="alert">{actionError}</div>}
    <AnalyticsState loading={loading} error={error} retry={retry}/>
    {data&&!goals.length&&<p className="analytics-empty">Ainda não há metas registradas.</p>}
    {goals.map(g=>{
      const editable=!studentId||g.createdBy===userId
      return <div key={g.id} className="analytics-goal"><div><strong>{g.title}</strong><span>{g.completed?'Concluída':'Em acompanhamento'}</span></div><p>{g.target}</p>{g.dueOn&&<small>Prazo: {dateLabel(g.dueOn)}</small>}
        {editable&&<button className="secondary-btn" disabled={busy===g.id} onClick={()=>action(g.id,()=>apiRequest('/progress/goals/'+g.id,{token,method:'PATCH',body:{completed:!g.completed}}))}>{g.completed?'Reabrir meta':'Marcar como concluída'}</button>}
        {!studentId&&g.createdBy===userId&&<ShareControl record={g} trainers={trainers} busy={busy===g.id} onSave={id=>action(g.id,()=>apiRequest('/progress/goals/'+g.id+'/share',{token,method:'PATCH',body:{trainerId:id||null}}))}/>}
        {editable&&<RemoveControl id={g.id} confirm={confirm} setConfirm={setConfirm} busy={busy===g.id} onRemove={()=>action(g.id,()=>apiRequest('/progress/goals/'+g.id,{token,method:'DELETE'}))}/>}
      </div>
    })}
  </section>
}
