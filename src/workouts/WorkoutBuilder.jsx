import React, { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, BookOpen, Check, ChevronDown, Copy, Dumbbell, ListChecks, Plus, Search, UserRound, X } from 'lucide-react'
import { apiRequest } from '../lib/api.js'
import { initialsOf } from '../lib/format.js'
import { workoutPrescriptions } from '../lib/prescriptions.js'
import { removeExerciseSelection, toggleExerciseSelection } from '../lib/selection.js'
import { normalizeVideoUrl } from '../lib/video.js'
import { useFeedback } from '../ui/FeedbackProvider.jsx'
import ExerciseNameField from '../ui/ExerciseNameField.jsx'
import { Avatar } from '../ui/Brand.jsx'
import { ExerciseLibrary } from './ExerciseLibrary.jsx'

export function TemplateBuilder({ gender, setPage, token, backend, refreshBackend }) {
  return <WorkoutBuilder gender={gender} setPage={setPage} token={token} backend={backend} refreshBackend={refreshBackend} templateMode/>
}

export function WorkoutBuilder({ gender='neutral', setPage, token, backend, refreshBackend, initialTemplateId = '', initialWorkoutId = '', initialExercises = [], templateMode: initialTemplateMode = false }) {
  const [modeState,setModeState]=useState(Boolean(initialTemplateMode)&&!initialWorkoutId)
  const templateMode=!initialWorkoutId&&modeState
  const linkedStudents=backend.students||[]
  const templates=backend.templates||[]
  const personalLibrary=backend.exercises||[]
  const [syncing,setSyncing]=useState(true)
  const [studentQuery,setStudentQuery]=useState('')
  const [studentOpen,setStudentOpen]=useState(false)
  const [selectedStudentId,setSelectedStudentId]=useState('')
  const [workoutDays,setWorkoutDays]=useState([])
  const [workoutName,setWorkoutName]=useState('')
  const [description,setDescription]=useState('')
  const [notes,setNotes]=useState('')
  const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`
  const normalizeItem=(ex={})=>({id:uid(),exerciseId:(ex.exerciseId||ex.id||null),name:ex.name||'',sets:String(ex.sets??3),reps:String(ex.reps??10),weight:String(ex.suggestedWeight??ex.weight??0),rest:String(ex.restSeconds??ex.rest??60),notes:ex.notes||'',videoUrl:ex.videoUrl||''})
  const makePrescription=(src={})=>({localId:uid(),id:src.id||null,name:src.name||'',notes:src.notes||'',estimatedMinutes:String(src.estimatedMinutes??45),scheduledDays:[...(src.scheduledDays||[])],items:(src.exercises||src.items||[]).map(normalizeItem)})
  const [initialSeed]=useState(()=>{
    if(initialWorkoutId)return{prescriptions:[],editingPrescription:null,prefilled:null}
    const seededList=Array.isArray(initialExercises)?initialExercises.filter(Boolean):[]
    const first=makePrescription(seededList.length?{items:seededList}:{})
    const prefilled=seededList.length&&first.items.length
      ?{prescriptionId:first.localId,firstId:first.items[0].id,count:first.items.length,names:first.items.map(i=>i.name)}
      :null
    return{prescriptions:[first],editingPrescription:first.localId,prefilled}
  })
  const [prescriptions,setPrescriptions]=useState(initialSeed.prescriptions)
  const [editingPrescription,setEditingPrescription]=useState(initialSeed.editingPrescription)
  const [loadedWorkoutId,setLoadedWorkoutId]=useState('')
  const [loadedTemplateId,setLoadedTemplateId]=useState(initialTemplateId||'')
  const [loadedTemplateSnapshot,setLoadedTemplateSnapshot]=useState('')
  const [editingItem,setEditingItem]=useState(null)
  const [prefilledSummary]=useState(initialSeed.prefilled)
  const [pickerTargetId,setPickerTargetId]=useState('')
  const [pickerSelection,setPickerSelection]=useState([])
  const [busy,setBusy]=useState('')
  const [saveError,setSaveError]=useState('')
  const [validationMode,setValidationMode]=useState(null)
  const feedback=useFeedback()
  const dayLabels=['D','S','T','Q','Q','S','S']
  const dayNames=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb']

  useEffect(()=>{let active=true;Promise.resolve(refreshBackend()).finally(()=>{if(active)setSyncing(false)});return()=>{active=false}},[])
  useEffect(()=>{
    if(prefilledSummary){
      const title=prefilledSummary.count===1?'1 exercício adicionado':`${prefilledSummary.count} exercícios adicionados`
      const preview=prefilledSummary.names.slice(0,2).join(', ')+(prefilledSummary.count>2?` e +${prefilledSummary.count-2}`:'')
      feedback.success(title,`${preview} já estão na primeira prescrição.`,{key:'builder-prefill-exercise'})
    }
  },[prefilledSummary])

  const sortedStudents=useMemo(()=>[...linkedStudents].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')),[linkedStudents])
  const matches=sortedStudents.filter(st=>{const q=studentQuery.trim().toLowerCase();return !q||st.name.toLowerCase().includes(q)||st.email.toLowerCase().includes(q)})
  const selectedStudent=linkedStudents.find(st=>st.id===selectedStudentId)||null
  const availableDays=selectedStudent?.availability||[]

  useEffect(()=>{
    if(!initialWorkoutId||loadedWorkoutId===initialWorkoutId)return
    const workout=backend.workouts?.find(w=>w.id===initialWorkoutId)
    if(!workout)return
    const loadedPrescriptions=workoutPrescriptions(workout)
    const days=[...new Set([...(workout.scheduledDays||[]),...loadedPrescriptions.flatMap(p=>p.scheduledDays||[])])].map(Number).filter(d=>Number.isInteger(d)&&d>=0&&d<=6).sort((a,b)=>a-b)
    setSelectedStudentId(workout.studentId||'');setWorkoutDays(days);setWorkoutName(workout.name||'');setDescription(workout.description||'');setNotes(workout.notes||'')
    setPrescriptions(loadedPrescriptions.map(p=>makePrescription(p)))
    setLoadedWorkoutId(initialWorkoutId)
  },[initialWorkoutId,loadedWorkoutId,backend.workouts])

  const templateSnapshot=(nameVal,descVal,notesVal,list)=>JSON.stringify({
    name:String(nameVal||'').trim(),
    description:String(descVal||'').trim(),
    notes:String(notesVal||'').trim(),
    prescriptions:(list||[]).map(p=>({
      name:String(p.name||'').trim(),
      notes:String(p.notes||'').trim(),
      estimatedMinutes:Number(p.estimatedMinutes)||0,
      items:(p.items||[]).map(ex=>({
        exerciseId:ex.exerciseId||null,
        name:String(ex.name||'').trim(),
        sets:Math.max(1,parseInt(ex.sets,10)||1),
        reps:Math.max(1,parseInt(ex.reps,10)||1),
        weight:Math.max(0,Number(String(ex.weight).replace(',','.'))||0),
        rest:Math.max(0,parseInt(ex.rest,10)||0),
        notes:String(ex.notes||'').trim(),
        videoUrl:normalizeVideoUrl(ex.videoUrl)
      }))
    }))
  })

  const applyTemplate=id=>{
    if(!id){setLoadedTemplateId('');setLoadedTemplateSnapshot('');return}
    const t=templates.find(x=>x.id===id);if(!t)return
    const source=Array.isArray(t.prescriptions)&&t.prescriptions.length
      ?t.prescriptions
      :[{name:t.name,notes:t.notes,estimatedMinutes:t.estimatedMinutes,scheduledDays:[],exercises:t.exercises||[]}]
    const nextPrescriptions=source.map(p=>makePrescription({...p,scheduledDays:[]}))
    const nextName=t.name||''
    const nextDesc=t.description||''
    const nextNotes=t.notes||''
    setLoadedTemplateId(t.id)
    setLoadedTemplateSnapshot(templateSnapshot(nextName,nextDesc,nextNotes,nextPrescriptions))
    setWorkoutName(nextName)
    setDescription(nextDesc)
    setNotes(nextNotes)
    setPrescriptions(nextPrescriptions)
    if(nextPrescriptions[0])setEditingPrescription(nextPrescriptions[0].localId)
  }
  useEffect(()=>{if(initialTemplateId&&templates.length&&!initialWorkoutId&&!templateMode)applyTemplate(initialTemplateId)},[initialTemplateId,templates.length])

  const chooseStudent=st=>{
    setSelectedStudentId(st.id);setStudentQuery('');setStudentOpen(false)
    const allowed=st.availability||[]
    setWorkoutDays(current=>current.filter(day=>allowed.includes(day)))
  }
  const toggleWorkoutDay=day=>{
    if(!availableDays.includes(day))return
    setWorkoutDays(current=>current.includes(day)?current.filter(x=>x!==day):[...current,day].sort((a,b)=>a-b))
  }
  const switchBuilderMode=nextTemplate=>{
    if(initialWorkoutId||nextTemplate===modeState)return
    setModeState(nextTemplate)
    setValidationMode(null)
    setSaveError('')
    if(!nextTemplate){
      const allowed=selectedStudent?.availability||[]
      setWorkoutDays(current=>current.filter(day=>allowed.includes(day)))
    }
  }

  const updatePrescription=(id,key,value)=>setPrescriptions(v=>v.map(p=>p.localId===id?{...p,[key]:value}:p))
  function addPrescription() {
    const next=makePrescription()
    setPrescriptions(current=>[...current,next])
    setEditingPrescription(next.localId)
  }
  function showPrescriptionChip(id) {
    requestAnimationFrame(()=>document.getElementById('prescription-chip-'+id)?.focus())
  }
  function duplicatePrescription(original) {
    const copy={
      ...original, id:null, localId:uid(), name:(original.name.trim()||'Sem nome')+' - cópia',
      scheduledDays:[...original.scheduledDays], items:original.items.map(item=>({...item,id:uid()}))
    }
    setPrescriptions(current=>current.flatMap(p=>p.localId===original.localId?[p,copy]:[p]))
    showPrescriptionChip(copy.localId)
  }
  function finishPrescription(id) {
    setEditingPrescription(null)
    showPrescriptionChip(id)
  }
  const removePrescription=id=>setPrescriptions(v=>v.length>1?v.filter(p=>p.localId!==id):v)
  const addSelectedExercises=(prescriptionId,selectedItems)=>{
    if(!selectedItems.length)return
    const created=selectedItems.map(normalizeItem)
    setPrescriptions(current=>current.map(p=>p.localId===prescriptionId?{...p,items:[...p.items,...created]}:p))
    setPickerTargetId('')
    setPickerSelection([])
    setEditingPrescription(prescriptionId)
    const count=created.length
    feedback.success(
      count===1?'1 exercício adicionado':`${count} exercícios adicionados`,
      count===1?`"${created[0].name}" foi incluído na prescrição.`:`${created.slice(0,2).map(i=>i.name).join(', ')}${count>2?` e +${count-2}`:''} foram incluídos na prescrição.`,
      {key:'builder-picker-added'}
    )
  }
  function addItem(pid) {
    const item=normalizeItem()
    setPrescriptions(current=>current.map(p=>p.localId===pid?{...p,items:[...p.items,item]}:p))
    setEditingItem(item.id)
    requestAnimationFrame(()=>document.getElementById('plan-field-exercise-'+item.id)?.focus())
  }
  const changeItem=(pid,id,patch)=>setPrescriptions(current=>current.map(p=>p.localId===pid?{...p,items:p.items.map(ex=>ex.id===id?{...ex,...patch}:ex)}:p))
  const removeItem=(pid,id)=>setPrescriptions(current=>current.map(p=>p.localId===pid?{...p,items:p.items.filter(ex=>ex.id!==id)}:p))
  function duplicateItem(pid,original) {
    const copy={...original,id:uid(),name:(original.name.trim()||'Sem nome')+' - cópia'}
    setPrescriptions(current=>current.map(p=>p.localId===pid?{...p,items:p.items.flatMap(ex=>ex.id===original.id?[ex,copy]:[ex])}:p))
    requestAnimationFrame(()=>document.getElementById('item-chip-'+copy.id)?.focus())
  }
  const mapped=(mode='workout')=>prescriptions.map(p=>({name:p.name.trim(),notes:p.notes,estimatedMinutes:Number(p.estimatedMinutes)||0,scheduledDays:mode==='template'?[]:workoutDays,exercises:p.items.map(ex=>({exerciseId:ex.exerciseId||null,name:ex.name.trim(),sets:Math.max(1,parseInt(ex.sets,10)||1),reps:Math.max(1,parseInt(ex.reps,10)||1),suggestedWeight:Math.max(0,Number(String(ex.weight).replace(',','.'))||0),restSeconds:Math.max(0,parseInt(ex.rest,10)||0),notes:ex.notes.trim(),videoUrl:normalizeVideoUrl(ex.videoUrl)}))}))
  function missingFields(mode) {
    const issues = []
    const add = (field, message) => issues.push({ field, message })
    if (mode==='workout' && !selectedStudent) add('student','Selecione o aluno que vai receber o treino.')
    if (mode==='workout' && selectedStudent && !workoutDays.length) {
      add('workout-days',availableDays.length
        ? 'Selecione pelo menos um dia para o treino.'
        : 'Peça ao aluno que informe os dias disponíveis antes de prescrever o treino.')
    }
    if (!workoutName.trim()) add('plan-name', mode==='template' ? 'Dê um nome ao template.' : 'Dê um nome ao treino.')
    if (!prescriptions.length) add('add-prescription','Adicione uma prescrição ao plano.')
    for (const [index,p] of prescriptions.entries()) {
      const label = p.name.trim() || `Prescrição ${index+1}`
      if (!p.name.trim()) add(`name-${p.localId}`,`Dê um nome à prescrição ${index+1}.`)
      if (!p.items.length) add(`add-${p.localId}`,`Adicione um exercício a “${label}”.`)
      for (const [position,ex] of p.items.entries()) {
        if (!ex.name.trim()) add(`exercise-${ex.id}`,`Informe o nome do exercício ${position+1} de “${label}”.`)
      }
    }
    return issues
  }
  const pending = validationMode ? missingFields(validationMode) : []
  function focusField(field) {
    const target = document.getElementById('plan-field-'+field)
    if (!target) return
    const editor=target.closest('.prescription-builder-card')
    if(editor?.hidden){
      setEditingPrescription(editor.dataset.prescription)
      requestAnimationFrame(()=>focusField(field))
      return
    }
    const item=target.closest('[data-exercise-editor]')
    if(item?.hidden){setEditingItem(item.dataset.exerciseEditor);requestAnimationFrame(()=>focusField(field));return}
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'center',inline:'nearest'})
  }
  function canSave(mode) {
    setValidationMode(mode)
    setSaveError('')
    const [first] = missingFields(mode)
    if (first) requestAnimationFrame(()=>focusField(first.field))
    return !first
  }
  function fieldProps(field) {
    const invalid = pending.some(issue=>issue.field===field)
    return {id:'plan-field-'+field,'aria-invalid':invalid||undefined,'aria-describedby':invalid?'plan-hint-'+field:undefined}
  }
  function fieldHint(field) {
    const issue = pending.find(item=>item.field===field)
    return issue && <small className="plan-field-hint" id={'plan-hint-'+field}>{issue.message}</small>
  }
  const save=async()=>{if(templateMode){await saveAsTemplate();return}if(!canSave('workout'))return;setBusy('workout');setSaveError('');try{const body={studentId:selectedStudent.id,templateId:loadedTemplateId||null,name:workoutName.trim(),description,notes,scheduledDays:workoutDays,prescriptions:mapped('workout')};await apiRequest(initialWorkoutId?`/workouts/${initialWorkoutId}`:'/workouts',{token,method:initialWorkoutId?'PATCH':'POST',body});await refreshBackend();feedback.success(initialWorkoutId?'Treino atualizado':'Treino prescrito',initialWorkoutId?'As alterações foram salvas.':'O plano foi enviado ao aluno.',{key:'workout-saved'});setPage('workouts')}catch(e){setSaveError(e.message)}finally{setBusy('')}}
  const saveAsTemplate=async()=>{if(!canSave('template'))return;setBusy('template');setSaveError('');try{const created=await apiRequest('/templates',{token,method:'POST',body:{name:workoutName.trim(),description,notes,prescriptions:mapped('template')}});await refreshBackend();if(created?.id){setLoadedTemplateId(created.id);setLoadedTemplateSnapshot(templateSnapshot(workoutName,description,notes,prescriptions))}feedback.success('Template salvo',`"${workoutName}" foi salvo com ${prescriptions.length} prescrições.`,{key:'template-saved'});if(templateMode)setPage('workouts')}catch(e){setSaveError(e.message)}finally{setBusy('')}}
  const showSaveAsTemplate=!templateMode&&(!loadedTemplateId||!loadedTemplateSnapshot||templateSnapshot(workoutName,description,notes,prescriptions)!==loadedTemplateSnapshot)


  const pickerTargetPrescription=prescriptions.find(p=>p.localId===pickerTargetId)||null
  if(syncing)return <div className="page-stack builder-page"><section className="panel empty-state"><Dumbbell size={34}/><h2>Atualizando dados...</h2></section></div>
  return <div className="page-stack builder-page"><button className="back-link" onClick={()=>setPage('workouts')}><ArrowLeft size={17}/> Voltar aos treinos</button><section className="page-heading"><span className="eyebrow">{templateMode?'Template de treino':initialWorkoutId?'Edição de treino':'Novo treino'}</span><h1>{templateMode?'Novo template':initialWorkoutId?'Editar plano de treino':'Montar plano de treino'}</h1><p>{templateMode?'O template representa o plano inteiro e mantém cada prescrição separada.':'Adicione quantas prescrições precisar. O treino não fica limitado a AB, ABC ou qualquer modelo fixo.'}</p></section>
    {!initialWorkoutId&&<div className="workouts-switch builder-mode-switch" role="tablist" aria-label="Tipo de criação">
      <button type="button" role="tab" aria-selected={!templateMode} className={!templateMode?'active':''} onClick={()=>switchBuilderMode(false)}><UserRound size={15}/> <span>Treino para aluno</span></button>
      <button type="button" role="tab" aria-selected={templateMode} className={templateMode?'active':''} onClick={()=>switchBuilderMode(true)}><ListChecks size={15}/> <span>Treino template</span></button>
    </div>}
    {prefilledSummary&&<div className="builder-prefill-banner" role="status"><span className="builder-prefill-icon" aria-hidden="true"><Check size={15}/></span><div><strong>{prefilledSummary.count===1?'1 exercício adicionado':`${prefilledSummary.count} exercícios adicionados`}</strong><span>{prefilledSummary.names.slice(0,2).join(', ')}{prefilledSummary.count>2?` e +${prefilledSummary.count-2}`:''} já {prefilledSummary.count===1?'está':'estão'} na primeira prescrição.</span></div><button type="button" className="text-btn" onClick={()=>{setEditingPrescription(prefilledSummary.prescriptionId);setEditingItem(prefilledSummary.firstId);requestAnimationFrame(()=>document.getElementById('item-chip-'+prefilledSummary.firstId)?.scrollIntoView({behavior:'smooth',block:'center'}))}}>Ver</button></div>}
    <div className="builder-layout"><div className="builder-main">
      <section className="panel form-panel"><h3>{templateMode?'Informações do template':'Informações do treino'}</h3><div className="form-grid">{!templateMode&&<label className="span-2 combo-field"><span>Aluno</span><div className="combo-box"><Search size={17}/><input {...fieldProps('student')} value={studentOpen?studentQuery:(selectedStudent?.name||'')} onFocus={()=>{setStudentQuery('');setStudentOpen(true)}} onChange={e=>{setStudentQuery(e.target.value);setStudentOpen(true)}} placeholder="Selecione o aluno"/>{studentOpen&&<div className="combo-menu">{matches.length?matches.map(st=><button type="button" key={st.id} onClick={()=>chooseStudent(st)}><Avatar initials={initialsOf(st.name)} size="xs"/><span><strong>{st.name}</strong><small>{st.email}</small></span></button>):<small>Nenhum aluno encontrado</small>}</div>}</div>{fieldHint('student')}</label>}{!templateMode&&<div className="span-2 prescription-days" role="group" aria-label="Dias do treino" tabIndex={-1} {...fieldProps('workout-days')}><strong>Dias do treino</strong><div className="weekday-picker readonly selectable-days">{dayLabels.map((d,i)=><button type="button" key={i} disabled={!availableDays.includes(i)} className={workoutDays.includes(i)?'active':''} onClick={()=>toggleWorkoutDay(i)}>{d}</button>)}</div><small>{selectedStudent?availableDays.length?`Disponibilidade de ${selectedStudent.name}: ${availableDays.map(i=>dayNames[i]).join(' · ')}`:'O aluno ainda não definiu disponibilidade.':'Selecione um aluno primeiro.'}</small>{fieldHint('workout-days')}</div>}<label className="span-2"><span>{templateMode?'Nome do template':'Nome do treino'}</span><input {...fieldProps('plan-name')} value={workoutName} onChange={e=>setWorkoutName(e.target.value)} placeholder="Ex.: Plano de hipertrofia"/>{fieldHint('plan-name')}</label><label className="span-2"><span>Descrição</span><textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="Objetivo e contexto do plano"/></label><label className="span-2"><span>Observações gerais</span><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Orientações gerais para o aluno"/></label>{!templateMode&&<label className="span-2"><span>Carregar template de treino</span><select value={loadedTemplateId} onChange={e=>applyTemplate(e.target.value)}><option value="">Selecione um template</option>{templates.map(t=>{const count=t.prescriptions?.length||1;return <option value={t.id} key={t.id}>{t.name} · {count} {count===1?'prescrição':'prescrições'}</option>})}</select></label>}</div></section>

      <div className="prescription-builder-head"><div><h2>Prescrições</h2><p>Ex.: A, B, C, Cardio, Mobilidade — você define livremente.</p></div><button type="button" className="secondary-btn" {...fieldProps('add-prescription')} onClick={addPrescription}><Plus size={17}/> Adicionar prescrição</button>{fieldHint('add-prescription')}</div>
      <div className="prescription-chips">{prescriptions.map(p=>{
        const label=p.name.trim()
        return <div className="prescription-chip" key={p.localId}>
          <button type="button" id={'prescription-chip-'+p.localId} aria-expanded={editingPrescription===p.localId}
            aria-controls={'prescription-editor-'+p.localId} onClick={()=>setEditingPrescription(editingPrescription===p.localId?null:p.localId)}>
            <span className={label?undefined:'prescription-placeholder'}>{label||'Sem nome'}</span><ChevronDown size={15} aria-hidden="true"/>
          </button>
        </div>
      })}</div>
      <div className="prescription-builder-list">{prescriptions.map(p=><section className="panel prescription-builder-card" id={'prescription-editor-'+p.localId} data-prescription={p.localId} hidden={editingPrescription!==p.localId} key={p.localId}><div className="panel-head"><div><h3>{p.name||'Sem nome'}</h3></div><div className="prescription-head-actions">
          <button type="button" aria-label="Duplicar prescrição" title="Duplicar prescrição" onClick={()=>duplicatePrescription(p)}><Copy size={17}/></button>
          <button type="button" className="remove-btn" aria-label="Remover prescrição" title="Remover prescrição" disabled={prescriptions.length===1} onClick={()=>removePrescription(p.localId)}><X size={17}/></button>
        </div></div>
        <div className="form-grid prescription-fields"><label><span>Nome</span><input {...fieldProps(`name-${p.localId}`)} value={p.name} onChange={e=>updatePrescription(p.localId,'name',e.target.value)} placeholder="Ex.: A — Peito"/>{fieldHint(`name-${p.localId}`)}</label><label><span>Tempo estimado (min)</span><input type="number" min="0" value={p.estimatedMinutes} onChange={e=>updatePrescription(p.localId,'estimatedMinutes',e.target.value)}/></label><label className="span-2"><span>Observações</span><textarea value={p.notes} onChange={e=>updatePrescription(p.localId,'notes',e.target.value)} placeholder="Orientações específicas desta prescrição"/></label></div>
        <div className="panel-head prescription-exercises-head"><div><h3>Exercícios</h3><p>{p.items.length} exercício(s)</p></div>
          <div className="builder-add-actions">
            <button type="button" className="secondary-btn compact" onClick={()=>{setPickerSelection([]);setPickerTargetId(p.localId)}}><BookOpen size={15}/> Escolher na biblioteca</button>
            <button type="button" className="secondary-btn compact" {...fieldProps(`add-${p.localId}`)} onClick={()=>addItem(p.localId)}><Plus size={15}/> Manual</button>
          </div>
        </div>{fieldHint(`add-${p.localId}`)}
        {p.items.length>0 && <div className="prescription-chips">{p.items.map(ex=><div className="prescription-chip" key={ex.id}>
          <button type="button" id={'item-chip-'+ex.id} aria-expanded={editingItem===ex.id} aria-controls={'item-editor-'+ex.id}
            onClick={()=>setEditingItem(editingItem===ex.id?null:ex.id)}><span className={ex.name.trim()?undefined:'prescription-placeholder'}>{ex.name.trim()||'Sem nome'}</span><ChevronDown size={15}/></button>
        </div>)}</div>}
        {p.items.map((ex,index)=><section className="exercise-editor" data-exercise-editor={ex.id} id={'item-editor-'+ex.id} hidden={editingItem!==ex.id} key={ex.id}>
          <div className="panel-head"><strong>Exercício {index+1}</strong><div className="prescription-head-actions">
            <button type="button" aria-label="Duplicar exercício" onClick={()=>duplicateItem(p.localId,ex)}><Copy size={17}/></button>
            <button type="button" className="remove-btn" aria-label="Remover exercício" onClick={()=>removeItem(p.localId,ex.id)}><X size={17}/></button>
          </div></div>
          <ExerciseNameField item={ex} library={personalLibrary} inputProps={fieldProps('exercise-'+ex.id)} hint={fieldHint('exercise-'+ex.id)}
            onName={name=>changeItem(p.localId,ex.id,{name,exerciseId:null})}
            onSelect={option=>changeItem(p.localId,ex.id,{name:option.name,exerciseId:option.id,videoUrl:option.videoUrl||''})}/>
          <div className="exercise-values">{[['sets','Séries',1],['reps','Repetições',1],['weight','Carga (kg)',0],['rest','Descanso (s)',0]].map(([key,label,min])=>
            <label key={key}>{label}<input type="number" min={min} step={key==='weight'?0.5:1} value={ex[key]} onChange={e=>changeItem(p.localId,ex.id,{[key]:e.target.value})}/></label>)}</div>
          <label>URL de vídeo<input value={ex.videoUrl} placeholder="Opcional" onChange={e=>changeItem(p.localId,ex.id,{videoUrl:e.target.value})}/></label>
          <label>Observações<textarea value={ex.notes} onChange={e=>changeItem(p.localId,ex.id,{notes:e.target.value})}/></label>
          <button type="button" className="secondary-btn" onClick={()=>{setEditingItem(null);requestAnimationFrame(()=>document.getElementById('item-chip-'+ex.id)?.focus())}}><Check size={16}/> Salvar exercício</button>
        </section>)}
        <button type="button" className="secondary-btn" onClick={()=>finishPrescription(p.localId)}><Check size={17}/> Salvar prescrição</button>
      </section>)}</div>
    </div><aside className="builder-side"><section className="panel summary-panel"><h3>Resumo do plano</h3>{!templateMode&&<div><span>Aluno</span><strong>{selectedStudent?.name||'—'}</strong></div>}<div><span>Prescrições</span><strong>{prescriptions.length}</strong></div><div><span>Exercícios</span><strong>{prescriptions.reduce((sum,p)=>sum+p.items.length,0)}</strong></div>{pending.length>0&&<section className="plan-pending"><strong>Falta preencher</strong><ul>{pending.map(({field,message})=><li key={field}><button type="button" onClick={()=>focusField(field)}>{message}</button></li>)}</ul></section>}{saveError&&<p className="app-error-banner plan-save-error" role="alert">{saveError}</p>}{showSaveAsTemplate&&<button className="secondary-btn full" disabled={Boolean(busy)} onClick={saveAsTemplate}>{busy==='template'?'Salvando template...':'Salvar treino como template'}</button>}<button className="primary-btn full" disabled={Boolean(busy)} onClick={save}>{templateMode?(busy==='template'?'Salvando...':'Salvar template de treino'):(busy==='workout'?'Salvando...':initialWorkoutId?'Salvar alterações':'Salvar e prescrever')} <Check size={17}/></button></section></aside></div>
    {pickerTargetId&&<div className="library-picker-overlay" role="dialog" aria-modal="true" aria-label="Escolher exercícios na biblioteca">
      <div className="library-picker-overlay-inner">
        <ExerciseLibrary
          pickerMode
          gender={templateMode?gender:selectedStudent?.visualGender||'neutral'}
          token={token}
          pickerTitle={pickerTargetPrescription?.name?.trim()||'Prescrição'}
          selection={pickerSelection}
          onToggleSelection={(ex,src)=>setPickerSelection(current=>toggleExerciseSelection(current,ex,src))}
          onRemoveSelection={key=>setPickerSelection(current=>removeExerciseSelection(current,key))}
          onClearSelection={()=>setPickerSelection([])}
          onCancelPicker={()=>{setPickerTargetId('');setPickerSelection([])}}
          onConfirmSelection={selectedItems=>addSelectedExercises(pickerTargetId,selectedItems)}
        />
      </div>
    </div>}
  </div>
}
