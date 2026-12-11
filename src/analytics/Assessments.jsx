import React,{useState} from 'react'
import { Plus,Ruler } from 'lucide-react'
import { apiRequest,fileToDataUrl } from '../lib/api.js'
import { useAnalytics } from './useAnalytics.js'
import { AnalyticsState,Metric,TrendChart } from './AnalyticsPrimitives.jsx'
import { ShareSelect,ShareControl,RemoveControl,MediaComparison } from './RecordControls.jsx'
import { MEASURES,localDate,mediaFileError } from './record-utils.js'
import { metric,dateLabel,signed } from './format.js'

function AssessmentForm({token,trainers,onSaved,onCancel}){
  const [values,setValues]=useState({measuredOn:localDate(),notes:'',trainerId:''})
  const [photo,setPhoto]=useState(null),[video,setVideo]=useState(null)
  const [busy,setBusy]=useState(false),[error,setError]=useState('')
  const update=(key,value)=>setValues(v=>({...v,[key]:value}))
  const save=async e=>{
    e.preventDefault();setError('')
    const invalid=mediaFileError(photo,'photo')||mediaFileError(video,'video')
    if(invalid){setError(invalid);return}
    setBusy(true)
    try{
      const [photoData,videoData]=await Promise.all([photo?fileToDataUrl(photo):null,video?fileToDataUrl(video):null])
      await apiRequest('/progress/assessments',{token,method:'POST',body:{...values,photo:photoData,video:videoData}})
      onSaved()
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  return <form className="panel analytics-section" onSubmit={save}><h3>Nova avaliação</h3><p className="analytics-help">Preencha apenas o que deseja acompanhar. Use condições de medição semelhantes ao comparar datas.</p>
    <label className="analytics-field">Data<input type="date" required value={values.measuredOn} onChange={e=>update('measuredOn',e.target.value)}/></label>
    <div className="analytics-two">{MEASURES.map(([key,label,unit])=><label key={key} className="analytics-field">{label} ({unit})<input type="number" inputMode="decimal" min="0.01" max="500" step="0.01" value={values[key]||''} onChange={e=>update(key,e.target.value)} placeholder="Opcional"/></label>)}</div>
    <label className="analytics-field">Observação<textarea maxLength={500} rows={3} value={values.notes} onChange={e=>update('notes',e.target.value)} placeholder="Contexto da avaliação ou nome do exercício"/></label>
    <label className="analytics-field">Foto de evolução (opcional)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPhoto(e.target.files?.[0]||null)}/><small>JPEG, PNG ou WebP · até 2 MB</small></label>
    <label className="analytics-field">Vídeo de execução (opcional)<input type="file" accept="video/mp4" onChange={e=>setVideo(e.target.files?.[0]||null)}/><small>MP4 · até 5 MB</small></label>
    <ShareSelect value={values.trainerId} onChange={id=>update('trainerId',id)} trainers={trainers}/>
    <p className="analytics-help">{values.trainerId?'Ao salvar, o professor selecionado poderá ver todas as medidas, observações e arquivos deste registro enquanto houver vínculo. Você pode revogar o acesso.':'Somente você poderá acessar este registro. Você pode compartilhar ou excluir depois.'}</p>
    {error&&<div className="app-error-banner" role="alert">{error}</div>}
    <div className="analytics-actions"><button type="button" className="secondary-btn" disabled={busy} onClick={onCancel}>Cancelar</button><button type="submit" className="primary-btn" disabled={busy}>{busy?'Salvando…':'Salvar avaliação'}</button></div>
  </form>
}

export function Assessments({token,studentId,trainers}){
  const path=studentId?'/trainer/students/'+studentId+'/assessments':'/progress/assessments'
  const {data,loading,error,retry}=useAnalytics(token,path,30)
  const [form,setForm]=useState(false),[field,setField]=useState('weight')
  const [busy,setBusy]=useState(''),[actionError,setActionError]=useState(''),[confirm,setConfirm]=useState('')
  const records=Array.isArray(data)?data:[]
  const choices=MEASURES.filter(([key])=>records.some(r=>r[key]!=null))
  const selected=choices.find(m=>m[0]===field)||choices[0]
  const points=selected?[...records].reverse().filter(r=>r[selected[0]]!=null).map(r=>({date:r.measuredOn,value:r[selected[0]]})):[]
  const action=async(id,request)=>{
    setBusy(id);setActionError('')
    try{await request();setConfirm('');retry()}catch(e){setActionError(e.message)}finally{setBusy('')}
  }
  return <div className="page-stack analytics">
    <section className="panel analytics-section"><div className="panel-head"><div><h3>Avaliações corporais</h3><p>{studentId?'Apenas registros compartilhados com você.':'Acompanhe medidas e arquivos privados ao longo do tempo.'}</p></div><Ruler size={20}/></div>{!studentId&&!form&&<button className="primary-btn" onClick={()=>setForm(true)}><Plus size={16}/> Nova avaliação</button>}
    <AnalyticsState loading={loading} error={error} retry={retry}/>
    {data&&selected&&<><label className="analytics-field">Medida<select value={selected[0]} onChange={e=>setField(e.target.value)}>{choices.map(([k,l,u])=><option key={k} value={k}>{l} ({u})</option>)}</select></label><div className="analytics-metrics compact"><Metric label="Primeiro registro" value={metric(points[0].value,' '+selected[2])}/><Metric label="Último registro" value={metric(points.at(-1).value,' '+selected[2])}/><Metric label="Variação" value={signed(points.at(-1).value-points[0].value,' '+selected[2])}/><Metric label="Registros" value={points.length}/></div><TrendChart points={points} field="value" unit={' '+selected[2]} label={selected[1]}/></>}
    {data&&!records.length&&<p className="analytics-empty">{studentId?'O aluno ainda não compartilhou avaliações com você.':'Nenhuma avaliação registrada. Registre quando quiser acompanhar uma mudança.'}</p>}</section>
    {form&&!studentId&&<AssessmentForm token={token} trainers={trainers} onSaved={()=>{setForm(false);retry()}} onCancel={()=>setForm(false)}/>}
    {actionError&&<div className="app-error-banner" role="alert">{actionError}</div>}
    {records.length>0&&<section className="panel analytics-section"><h3>Registros de avaliação</h3>{records.map(r=><details key={r.id} className="analytics-record"><summary>{dateLabel(r.measuredOn)} <span>{r.hasPhoto?'Foto · ':''}{r.hasVideo?'Vídeo · ':''}{r.weight!=null?metric(r.weight,' kg'):'Avaliação'}</span></summary><div className="analytics-record-content"><div className="analytics-measure-values">{MEASURES.filter(([k])=>r[k]!=null).map(([k,l,u])=><span key={k}>{l}: <strong>{metric(r[k],' '+u)}</strong></span>)}</div>{r.notes&&<p>{r.notes}</p>}{!studentId&&<><ShareControl record={r} trainers={trainers} busy={busy===r.id} onSave={id=>action(r.id,()=>apiRequest('/progress/assessments/'+r.id+'/share',{token,method:'PATCH',body:{trainerId:id||null}}))}/><RemoveControl id={r.id} confirm={confirm} setConfirm={setConfirm} busy={busy===r.id} onRemove={()=>action(r.id,()=>apiRequest('/progress/assessments/'+r.id,{token,method:'DELETE'}))}/></>}</div></details>)}</section>}
    <MediaComparison records={records} token={token} kind="photo"/><MediaComparison records={records} token={token} kind="video"/>
  </div>
}
