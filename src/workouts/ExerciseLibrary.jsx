import React, { useEffect, useState } from 'react'
import { ArrowLeft, BookOpen, Check, Plus, Search, Video, X } from 'lucide-react'
import { apiBlob, apiRequest, fileToDataUrl } from '../lib/api.js'
import { isExerciseSelected } from '../lib/selection.js'
import { useActionError, useFeedback } from '../ui/FeedbackProvider.jsx'
import CreateExerciseModal from '../ui/CreateExerciseModal.jsx'
import ExerciseSelectionTray from '../ui/ExerciseSelectionTray.jsx'
import LoadingStatus from '../ui/LoadingStatus.jsx'
import VideoPlayer from '../ui/VideoPlayer.jsx'

export function ExerciseLibrary({ setPage, token, selection = [], onToggleSelection, onRemoveSelection, onClearSelection, onConfirmSelection, pickerMode = false, pickerTitle = '', onCancelPicker }) {
  const [source,setSource]=useState('atlas')
  const [items,setItems]=useState([])
  const [filters,setFilters]=useState({name:'',category:'',muscle:''})
  const [modal,setModal]=useState(false)
  const [videoSrc,setVideoSrc]=useState('')
  const [videoTitle,setVideoTitle]=useState('')
  const [busy,setBusy]=useState('load')
  const setError=useActionError()
  const feedback=useFeedback()

  const load=async(next=filters)=>{setBusy('load');setError('');try{const q=new URLSearchParams();Object.entries(next).forEach(([k,v])=>{if(String(v||'').trim())q.set(k,String(v).trim())});setItems(await apiRequest(`/exercises${q.toString()?`?${q.toString()}`:''}`,{token}))}catch(e){setError(e.message)}finally{setBusy('')}}
  useEffect(()=>{load()},[])

  const submit=async(payload)=>{if(!payload.name.trim())return;setBusy('save');setError('');try{let videoBase64='',videoMime='',videoFilename='';if(payload.videoFile){videoBase64=await fileToDataUrl(payload.videoFile);videoMime=payload.videoFile.type;videoFilename=payload.videoFile.name}const created=await apiRequest('/exercises',{token,method:'POST',body:{name:payload.name,category:payload.category,muscleGroups:payload.muscleGroups,description:payload.description,videoUrl:payload.videoUrl,videoBase64,videoMime,videoFilename}});setModal(false);setSource('personal');await load();if(pickerMode&&created?.id&&onToggleSelection)onToggleSelection(created,'personal');feedback.success('Exercício salvo',pickerMode?'Salvo na biblioteca e adicionado à seleção.':'O exercício foi adicionado à sua biblioteca.',{key:'exercise-saved'})}catch(e){setError(e.message)}finally{setBusy('')}}
  const play=async(ex)=>{setError('');try{if(videoSrc.startsWith('blob:'))URL.revokeObjectURL(videoSrc);if(ex.videoUrl){setVideoSrc(ex.videoUrl);setVideoTitle(ex.name);return}if(ex.hasUploadedVideo){const blob=await apiBlob(`/exercises/${ex.id}/video`,token);setVideoSrc(URL.createObjectURL(blob));setVideoTitle(ex.name)}}catch(e){setError(e.message)}}
  const remove=async id=>{setBusy(id);setError('');try{await apiRequest(`/exercises/${id}`,{token,method:'DELETE'});await load();feedback.success('Exercício removido','O item saiu da sua biblioteca.',{key:'exercise-removed'})}catch(e){setError(e.message)}finally{setBusy('')}}
  const display=items.filter(ex=>source==='atlas'?ex.ownerId===null:ex.ownerId!==null)
  const loading=busy==='load'

  return <div className={`page-stack library-page${selection.length?' has-selection-tray':''}${pickerMode?' library-picker-page':''}`}>
    {pickerMode&&<div className="library-picker-topbar">
      <button type="button" className="back-link" onClick={onCancelPicker}><ArrowLeft size={17}/> Voltar à prescrição</button>
      <button type="button" className="secondary-btn compact" onClick={()=>setModal(true)}><Plus size={15}/> Novo exercício</button>
    </div>}
    <section className="page-heading action-heading">
      <div>
        <span className="eyebrow">{pickerMode?'Seleção de exercícios':'Biblioteca'}</span>
        <h1>{pickerMode?'Escolher exercícios':'Exercícios'}</h1>
        <p>{pickerMode?`Toque nos exercícios para incluir em "${pickerTitle||'Prescrição'}".`:'Selecione exercícios do catálogo Atlas ou da sua biblioteca pessoal.'}</p>
      </div>
      {!pickerMode&&<button type="button" className="primary-btn" onClick={()=>setModal(true)}><Plus size={18}/> Novo exercício</button>}
    </section>
    <section className="panel library-search-panel" aria-label="Pesquisar exercícios">
      <div className="library-switch" role="group" aria-label="Origem dos exercícios">
        <button type="button" aria-pressed={source==='atlas'} onClick={()=>setSource('atlas')}>Catálogo Atlas</button>
        <button type="button" aria-pressed={source==='personal'} onClick={()=>setSource('personal')}>Pessoal</button>
      </div>
      <form className="library-search-form" onSubmit={event=>{event.preventDefault();if(!loading)load()}}>
        <label className="library-query">Nome do exercício
          <input type="search" value={filters.name} onChange={e=>setFilters(v=>({...v,name:e.target.value}))} placeholder="Ex.: agachamento"/>
        </label>
          <label>Categoria<input value={filters.category} onChange={e=>setFilters(v=>({...v,category:e.target.value}))} placeholder="Ex.: força"/></label>
          <label>Grupo muscular<input value={filters.muscle} onChange={e=>setFilters(v=>({...v,muscle:e.target.value}))} placeholder="Ex.: pernas"/></label>
        <button type="submit" className="secondary-btn library-submit" disabled={loading}><Search size={16} aria-hidden="true"/>{loading?'Buscando…':'Buscar'}</button>
      </form>
    </section>
    {loading&&!display.length?<LoadingStatus variant="list" className="panel">Carregando exercícios…</LoadingStatus>:display.length?<div className="exercise-library-grid">{display.map(ex=>{
      const selected=isExerciseSelected(selection,ex,source)
      return <article className={`panel exercise-library-card${selected?' is-selected':''}`} key={ex.id}>
        <div className="panel-head">
          <div><h3>{ex.name}</h3><p>{ex.category || 'Sem categoria'}</p></div>
          {source==='personal'&&!pickerMode&&<button type="button" className="remove-btn" aria-label="Excluir exercício" disabled={busy===ex.id} onClick={()=>remove(ex.id)}><X size={16}/></button>}
        </div>
        {ex.imageUrl&&<div className="atlas-exercise-frames"><img className="external-exercise-image" src={ex.imageUrl} alt={`Posição inicial de ${ex.name}`} loading="lazy"/>{ex.imageEndUrl&&<img className="external-exercise-image" src={ex.imageEndUrl} alt={`Posição final de ${ex.name}`} loading="lazy"/>}</div>}
        {ex.equipment&&<p className="exercise-description">Equipamento: {ex.equipment}</p>}
        <div className="muscle-tags">{(ex.muscleGroups||[]).slice(0,6).map(m=><span key={m}>{m}</span>)}</div>
        <p className="exercise-description">{ex.description || 'Sem descrição.'}</p>
        <div className="exercise-card-actions">
          {(ex.videoUrl||ex.hasUploadedVideo)&&<button type="button" className="secondary-btn compact" onClick={()=>play(ex)}><Video size={16}/> Ver vídeo</button>}
          <button type="button" aria-pressed={selected} className={selected?'select-exercise-btn selected':'select-exercise-btn'} onClick={()=>onToggleSelection?onToggleSelection(ex,source):setPage('builder')}>
            {selected?<><Check size={15}/> Selecionado</>:<><Plus size={15}/> Selecionar</>}
          </button>
        </div>
      </article>
    })}</div>:<section className="panel empty-state"><BookOpen size={34}/><h3>Nenhum exercício encontrado</h3><p>{source==='atlas'?'Tente outra busca no catálogo Atlas.':'Cadastre o primeiro exercício ou ajuste os filtros.'}</p></section>}
    <ExerciseSelectionTray
      items={selection}
      confirmLabel={pickerMode?'Adicionar à prescrição':'Usar no treino'}
      floatingOverNav={!pickerMode}
      onRemove={onRemoveSelection}
      onClear={onClearSelection}
      onConfirm={onConfirmSelection}
    />
    {modal&&<CreateExerciseModal busy={busy==='save'} onClose={()=>setModal(false)} onSubmit={submit}/>}
    {videoSrc&&<div className="modal-backdrop" onClick={()=>{if(videoSrc.startsWith('blob:'))URL.revokeObjectURL(videoSrc);setVideoSrc('')}}><div className="video-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>{if(videoSrc.startsWith('blob:'))URL.revokeObjectURL(videoSrc);setVideoSrc('')}}><X size={18}/></button><h3>{videoTitle}</h3><VideoPlayer src={videoSrc} title={videoTitle} autoPlay showExternalLink/></div></div>}
  </div>
}
