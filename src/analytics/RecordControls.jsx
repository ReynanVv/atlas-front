import React,{useState,useEffect} from 'react'
import { apiBlob } from '../lib/api.js'
import { dateLabel } from './format.js'

export function ShareSelect({value,onChange,trainers,label='Compartilhamento'}){
  return <label className="analytics-field">{label}<select value={value} onChange={e=>onChange(e.target.value)}><option value="">Privado · somente eu</option>{trainers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}{value&&!trainers.some(t=>t.id===value)&&<option value={value}>Professor sem vínculo atual</option>}</select></label>
}
export function ShareControl({record,trainers,onSave,busy}){
  const [trainer,setTrainer]=useState(record.trainerId||'')
  useEffect(()=>{setTrainer(record.trainerId||'')},[record.trainerId])
  return <div className="analytics-share-control"><ShareSelect value={trainer} onChange={setTrainer} trainers={trainers}/><button className="secondary-btn" disabled={busy||trainer===(record.trainerId||'')} onClick={()=>onSave(trainer)}>Aplicar</button></div>
}
export function RemoveControl({id,confirm,setConfirm,busy,onRemove}){
  return confirm===id?<div className="analytics-remove"><p>Excluir permanentemente este registro?</p><button className="secondary-btn" onClick={()=>setConfirm('')} disabled={busy}>Cancelar</button><button className="danger-outline-btn" onClick={onRemove} disabled={busy}>{busy?'Excluindo…':'Excluir'}</button></div>:<button className="secondary-btn" onClick={()=>setConfirm(id)} disabled={busy}>Excluir</button>
}
export function PrivateMedia({token,record,kind}){
  const key=record?.id||''
  const [state,setState]=useState({key:'',url:'',error:''})
  useEffect(()=>{
    if(!key)return
    let live=true,url=''
    setState({key,url:'',error:''})
    apiBlob('/progress/assessments/'+key+'/media/'+kind,token).then(blob=>{
      if(!live)return
      url=URL.createObjectURL(blob);setState({key,url,error:''})
    }).catch(e=>{if(live)setState({key,url:'',error:e.message})})
    return ()=>{live=false;if(url)URL.revokeObjectURL(url)}
  },[key,kind,token])
  if(!record)return null
  const visible=state.key===key?state:{url:'',error:''}
  return <figure className="analytics-media"><figcaption>{dateLabel(record.measuredOn)}</figcaption>{visible.error?<p role="alert">{visible.error}</p>:!visible.url?<p>Carregando arquivo protegido…</p>:kind==='photo'?<img src={visible.url} alt={'Foto de evolução de '+dateLabel(record.measuredOn)}/>:<video src={visible.url} controls playsInline preload="metadata"/>}</figure>
}
export function MediaComparison({records,token,kind}){
  const eligible=records.filter(r=>kind==='photo'?r.hasPhoto:r.hasVideo)
  const [first,setFirst]=useState('')
  const [second,setSecond]=useState('')
  const a=eligible.find(r=>r.id===first),b=eligible.find(r=>r.id===second)
  if(!eligible.length)return null
  return <section className="panel analytics-section"><div className="panel-head"><div><h3>{kind==='photo'?'Comparar fotos':'Comparar vídeos de execução'}</h3><p>Escolha registros para ver lado a lado. Os arquivos não são públicos.</p></div></div><div className="analytics-two"><label className="analytics-field">Primeiro registro<select value={a?.id||''} onChange={e=>setFirst(e.target.value)}><option value="">Selecionar</option>{eligible.map(r=><option value={r.id} key={r.id}>{dateLabel(r.measuredOn)}{r.notes?' · '+r.notes.slice(0,40):''}</option>)}</select></label><label className="analytics-field">Segundo registro<select value={b?.id||''} onChange={e=>setSecond(e.target.value)}><option value="">Selecionar</option>{eligible.filter(r=>r.id!==a?.id).map(r=><option value={r.id} key={r.id}>{dateLabel(r.measuredOn)}{r.notes?' · '+r.notes.slice(0,40):''}</option>)}</select></label></div><div className="analytics-two"><PrivateMedia token={token} record={a} kind={kind}/>{b?.id!==a?.id&&<PrivateMedia token={token} record={b} kind={kind}/>}</div></section>
}
