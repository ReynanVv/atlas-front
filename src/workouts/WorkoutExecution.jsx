import { ExerciseFrames } from '../ui/ExerciseFrames.jsx'
import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, ChevronDown, ChevronLeft, Dumbbell, Pause, Play, RotateCcw, SkipForward, TimerReset, Trophy, Video } from 'lucide-react'
import { apiBlob, apiRequest } from '../lib/api.js'
import { workoutPrescriptions } from '../lib/prescriptions.js'
import { useFeedback } from '../ui/FeedbackProvider.jsx'
import VideoPlayer from '../ui/VideoPlayer.jsx'
import { WorkoutFeedback } from '../analytics/WorkoutFeedback.jsx'
import '../analytics/analytics.css'

export function WorkoutExecution({ gender='neutral', setPage, token, workout, initialPrescriptionId = '', refreshBackend }) {
  const prescriptions=workoutPrescriptions(workout)
  const [prescriptionId,setPrescriptionId]=useState(initialPrescriptionId||prescriptions[0]?.id||'')
  const [session,setSession]=useState(null)
  const [drafts,setDrafts]=useState({})
  const [saved,setSaved]=useState({})
  const [currentStep,setCurrentStep]=useState(0)
  const [restMode,setRestMode]=useState(false)
  const [timerSeconds,setTimerSeconds]=useState(0)
  const [timerRunning,setTimerRunning]=useState(false)
  const [showSummary,setShowSummary]=useState(false)
  const [showNote,setShowNote]=useState(false)
  const [workoutPaused,setWorkoutPaused]=useState(false)
  const [touchStart,setTouchStart]=useState(null)
  const [loading,setLoading]=useState(false)
  const [busy,setBusy]=useState('')
  const [error,setError]=useState('')
  const [finalNotes,setFinalNotes]=useState('')
  const [feeling,setFeeling]=useState('')
  const [loadFeedback,setLoadFeedback]=useState('')
  const [videoSrc,setVideoSrc]=useState('')
  const [videoLoading,setVideoLoading]=useState(false)
  const videoRef=useRef(null)
  const touchedWeightRef=useRef(new Set())
  const savedFeedbackRef=useRef(false)
  const feedback=useFeedback()
  const prescription=prescriptions.find(p=>p.id===prescriptionId)||null

  useEffect(()=>{
    if(initialPrescriptionId)setPrescriptionId(initialPrescriptionId)
    else if(prescriptions.length===1)setPrescriptionId(prescriptions[0].id)
  },[workout?.id,initialPrescriptionId])

  useEffect(()=>{
    let cancelled=false
    const loadSession=async()=>{
      if(!workout||!prescriptionId){setSession(null);return}
      setLoading(true);setError('')
      try{
        const latest=prescription?.latestSession
        const started=latest&&!latest.completedAt?latest:await apiRequest(`/workouts/${workout.id}/start`,{token,method:'POST',body:{prescriptionId}})
        const [data,previous,storedFeedback]=await Promise.all([
          apiRequest(`/sessions/${started.id}`,{token}),
          apiRequest(`/sessions/${started.id}/previous-performance`,{token}).catch(()=>[]),
          apiRequest(`/sessions/${started.id}/feedback`,{token}).catch(()=>null)
        ])
        const previousById=new Map(previous.map(x=>[x.exerciseId,x]))
        data.exercises=(data.exercises||[]).map(ex=>({...ex,lastPerformance:previousById.get(ex.id)||null}))
        if(cancelled)return
        const nextDrafts={},nextSaved={},flat=[]
        touchedWeightRef.current=new Set()
        for(const ex of data.exercises||[]){
          const exLogs=(data.logs||[]).filter(item=>item.exerciseId===ex.id)
          let carryWeight=ex.lastPerformance?.weight??ex.lastWeight??ex.suggestedWeight
          for(let n=1;n<=ex.sets;n++){
            const log=exLogs.find(item=>item.setNumber===n)
            const key=`${ex.id}:${n}`
            const weightValue=log?.weight??carryWeight
            if(log?.completed&&Number(log.weight)>0)carryWeight=log.weight
            nextDrafts[key]={reps:log?.reps??ex.reps,weight:weightValue,notes:log?.notes||''}
            if(log?.completed)nextSaved[key]=true
            flat.push(key)
          }
        }
        const firstPending=flat.findIndex(key=>!nextSaved[key])
        setSession(data)
        setDrafts(nextDrafts)
        setSaved(nextSaved)
        setCurrentStep(firstPending<0?Math.max(0,flat.length-1):firstPending)
        setShowSummary(firstPending<0&&flat.length>0)
        setFinalNotes(data.notes||'')
        setFeeling(storedFeedback?.feeling||'');setLoadFeedback(storedFeedback?.loadFeedback||'');savedFeedbackRef.current=Boolean(storedFeedback?.feeling||storedFeedback?.loadFeedback)
      }catch(e){if(!cancelled)setError(e.message)}
      finally{if(!cancelled)setLoading(false)}
    }
    loadSession()
    return()=>{cancelled=true}
  },[workout?.id,prescriptionId])

  const exercises=session?.exercises||[]
  const steps=exercises.flatMap((exercise,exerciseIndex)=>
    Array.from({length:Number(exercise.sets||0)},(_,i)=>({
      key:`${exercise.id}:${i+1}`,
      exercise,
      exerciseIndex,
      setNumber:i+1,
    }))
  )
  const step=steps[currentStep]||null
  const activeExercise=step?.exercise||null
  const savedCount=Object.values(saved).filter(Boolean).length
  const totalSets=steps.length
  const percent=totalSets?Math.round(savedCount/totalSets*100):0

  useEffect(()=>{
    let cancelled=false
    let blobUrl=''
    const loadVideo=async()=>{
      setVideoSrc('')
      if(!activeExercise)return
      if(activeExercise.videoUrl){setVideoSrc(activeExercise.videoUrl);return}
      if(!activeExercise.exerciseId)return
      setVideoLoading(true)
      try{
        const blob=await apiBlob(`/exercises/${activeExercise.exerciseId}/video`,token)
        if(cancelled)return
        blobUrl=URL.createObjectURL(blob)
        setVideoSrc(blobUrl)
      }catch{
        if(!cancelled)setVideoSrc('')
      }finally{
        if(!cancelled)setVideoLoading(false)
      }
    }
    loadVideo()
    return()=>{cancelled=true;if(blobUrl)URL.revokeObjectURL(blobUrl)}
  },[activeExercise?.id,activeExercise?.videoUrl,activeExercise?.exerciseId,token])

  useEffect(()=>{
    if(!restMode||!timerRunning||workoutPaused)return
    if(timerSeconds<=0){
      setTimerRunning(false)
      setRestMode(false)
      setCurrentStep(v=>Math.min(steps.length-1,v+1))
      return
    }
    const id=setInterval(()=>setTimerSeconds(v=>Math.max(0,v-1)),1000)
    return()=>clearInterval(id)
  },[restMode,timerRunning,timerSeconds,steps.length,workoutPaused])

  const updateDraft=(key,field,value)=>{
    if(field==='weight')touchedWeightRef.current.add(key)
    setDrafts(v=>({...v,[key]:{...v[key],[field]:value}}))
    setSaved(v=>({...v,[key]:false}))
  }

  const completeSet=async()=>{
    if(!session||!step)return
    const draft=drafts[step.key]||{}
    const savedWeight=Number(draft.weight)||0
    const savedReps=Number(draft.reps)||0
    setBusy(step.key);setError('')
    try{
      await apiRequest(`/sessions/${session.id}/exercises/${step.exercise.id}/sets/${step.setNumber}`,{
        token,method:'PUT',
        body:{reps:savedReps,weight:savedWeight,notes:draft.notes||''}
      })
      setSaved(v=>({...v,[step.key]:true}))
      if(String(draft.weight??'').trim()!==''){
        setDrafts(current=>{
          const next={...current}
          for(let n=step.setNumber+1;n<=Number(step.exercise.sets||0);n++){
            const nextKey=`${step.exercise.id}:${n}`
            if(!saved[nextKey]&&!touchedWeightRef.current.has(nextKey)){
              next[nextKey]={...next[nextKey],weight:savedWeight}
            }
          }
          return next
        })
      }
      if(currentStep>=steps.length-1){
        setShowSummary(true)
        return
      }
      const rest=Math.max(0,Number(step.exercise.restSeconds)||0)
      if(rest){
        setTimerSeconds(rest)
        setTimerRunning(true)
        setRestMode(true)
      }else{
        setCurrentStep(v=>Math.min(steps.length-1,v+1))
      }
    }catch(e){setError(e.message)}
    finally{setBusy('')}
  }

  const finish=async()=>{
    if(!session)return
    setBusy('finish');setError('')
    try{
      if(feeling||loadFeedback||savedFeedbackRef.current){
        await apiRequest(`/sessions/${session.id}/feedback`,{token,method:'PUT',body:{feeling:feeling||null,loadFeedback:loadFeedback||null}})
        savedFeedbackRef.current=true
      }
      await apiRequest(`/sessions/${session.id}/complete`,{token,method:'POST',body:{notes:finalNotes}})
      await refreshBackend()
      feedback.success('Treino concluído','Sua execução foi salva no histórico.',{key:'workout-completed'})
      setPage('home')
    }catch(e){setError(e.message)}
    finally{setBusy('')}
  }

  const pauseWorkout=()=>{
    videoRef.current?.pause()
    setWorkoutPaused(true)
  }

  const resumeWorkout=()=>{
    setWorkoutPaused(false)
  }

  const goToStep=index=>{
    if(!steps.length)return
    setRestMode(false);setTimerRunning(false);setShowSummary(false)
    setCurrentStep(Math.max(0,Math.min(steps.length-1,index)))
  }

  const nextStep=()=>{
    if(currentStep<steps.length-1)goToStep(currentStep+1)
    else if(savedCount===totalSets)setShowSummary(true)
  }

  const previousStep=()=>goToStep(currentStep-1)

  const onTouchEnd=e=>{
    if(touchStart===null||restMode||showSummary||workoutPaused)return
    const diff=e.changedTouches[0].clientX-touchStart
    setTouchStart(null)
    if(Math.abs(diff)<55)return
    if(diff>0)previousStep()
    else nextStep()
  }

  const timerText=`${String(Math.floor(timerSeconds/60)).padStart(2,'0')}:${String(timerSeconds%60).padStart(2,'0')}`
  const nextStepData=steps[Math.min(steps.length-1,currentStep+1)]
  const currentExerciseSetCount=activeExercise?Number(activeExercise.sets||0):0
  const allSaved=totalSets>0&&savedCount===totalSets

  if(!workout)return <div className="page-stack"><button className="back-link" onClick={()=>setPage('home')}><ArrowLeft size={17}/> Voltar</button><section className="panel empty-state"><h2>Nenhum treino selecionado</h2></section></div>
  if(!prescriptionId&&prescriptions.length>1)return <div className="page-stack"><button className="back-link" onClick={()=>setPage('home')}><ArrowLeft size={17}/> Voltar</button><section className="page-heading"><span className="eyebrow">{workout.name}</span><h1>Qual prescrição você vai executar?</h1></section><div className="prescription-choice-grid">{prescriptions.map(p=><button className="panel" key={p.id} onClick={()=>setPrescriptionId(p.id)}><Dumbbell size={25}/><strong>{p.name}</strong><span>{p.exercises?.length||0} exercícios · {p.estimatedMinutes||0} min</span></button>)}</div></div>
  if(loading)return <div className="workout-story-loading"><Dumbbell size={34}/><h2>Preparando seu treino...</h2></div>
  if(error&&!session)return <div className="page-stack"><button className="back-link" onClick={()=>setPage('home')}><ArrowLeft size={17}/> Voltar</button><div className="app-error-banner">{error}</div></div>

  return <div className="workout-story" onTouchStart={e=>{if(e.target.closest('.story-exercise-media'))return;setTouchStart(e.touches[0].clientX)}} onTouchEnd={onTouchEnd}>
    <header className="workout-story-top">
      <div className="story-progress-bars">{steps.map((item,index)=><button key={item.key} aria-label={`Ir para série ${index+1}`} onClick={()=>goToStep(index)} className={saved[item.key]?'done':index===currentStep&&!showSummary?'active':''}><i/></button>)}</div>
      <div className="story-toolbar">
        <button className="story-back" onClick={()=>setPage('home')}><ChevronLeft size={21}/><span>{workout.name}</span></button>
        <div className="story-toolbar-actions"><span>{percent}%</span><button onClick={pauseWorkout}><Pause size={17}/> Pausar</button></div>
      </div>
    </header>

    {error&&<div className="story-error">{error}</div>}

    {workoutPaused&&<div className="story-pause-overlay" role="dialog" aria-modal="true" aria-label="Treino pausado">
      <div className="story-pause-card">
        <div className="story-pause-icon"><Pause size={30}/></div>
        <span className="eyebrow">Treino pausado</span>
        <h2>Fica por aqui.</h2>
        <p>Nada avança enquanto estiver pausado. Sua série, o descanso e todo o progresso permanecem exatamente como estão.</p>
        <div className="story-pause-context">
          <span>{restMode?'Descanso atual':'Etapa atual'}</span>
          <strong>{restMode?timerText:(activeExercise?(activeExercise.name+' · série '+(step?.setNumber||1)):'Treino')}</strong>
        </div>
        <button className="story-primary story-resume-btn" onClick={resumeWorkout}><Play size={19}/> Retomar treino</button>
      </div>
    </div>}

    {showSummary?<main className="story-summary">
      <div className="story-summary-icon"><Trophy size={35}/></div>
      <span className="eyebrow">Prescrição concluída</span>
      <h1>Mandou bem.</h1>
      <p>Você concluiu {savedCount} de {totalSets} séries. Revise se quiser ou finalize para salvar no histórico.</p>
      <div className="story-summary-stats"><div><strong>{exercises.length}</strong><span>exercícios</span></div><div><strong>{totalSets}</strong><span>séries</span></div><div><strong>{percent}%</strong><span>progresso</span></div></div>
      <WorkoutFeedback feeling={feeling} setFeeling={setFeeling} load={loadFeedback} setLoad={setLoadFeedback}/>
      <label className="story-final-note"><span>Observação final <small>opcional</small></span><textarea value={finalNotes} onChange={e=>setFinalNotes(e.target.value)} placeholder="Algo que seu treinador precisa saber?"/></label>
      <div className="story-summary-actions"><button className="secondary-btn" onClick={()=>goToStep(Math.max(0,steps.length-1))}><RotateCcw size={17}/> Revisar</button><button className="story-primary" disabled={!allSaved||busy==='finish'} onClick={finish}>{busy==='finish'?'Salvando...':'Finalizar treino'} <Trophy size={18}/></button></div>
    </main>:restMode?<main className="story-rest">
      <div className="story-rest-pulse"><TimerReset size={30}/></div>
      <span className="eyebrow">Descanso</span>
      <div className="story-rest-time">{timerText}</div>
      <p>Respira. A próxima etapa entra automaticamente quando o tempo acabar.</p>
      {nextStepData&&<div className="story-next-preview"><span>Próximo</span><strong>{nextStepData.exercise.name}</strong><small>Série {nextStepData.setNumber} de {nextStepData.exercise.sets}</small></div>}
      <div className="story-rest-adjust"><button onClick={()=>setTimerSeconds(v=>Math.max(0,v-15))}>-15s</button><button className="story-rest-play" onClick={()=>setTimerRunning(v=>!v)}>{timerRunning?<><Pause size={18}/> Pausar</>:<><Play size={18}/> Continuar</>}</button><button onClick={()=>setTimerSeconds(v=>v+15)}>+15s</button></div>
      <button className="story-skip-rest" onClick={()=>{setRestMode(false);setTimerRunning(false);nextStep()}}>Pular descanso <SkipForward size={16}/></button>
    </main>:step?<main className="story-stage">
      <section className="story-exercise-media">
        {videoLoading?<div className="story-video-placeholder"><Video size={30}/><span>Carregando vídeo...</span></div>:videoSrc?<VideoPlayer src={videoSrc} title={activeExercise.name} videoRef={videoRef} autoPlay loop className="story-video-player"/>:<ExerciseFrames exercise={activeExercise} gender={gender} className="story-exercise-frames" fallback={<div className="story-video-placeholder"><Dumbbell size={34}/><strong>{activeExercise.name}</strong><span>Sem mídia cadastrada para este exercício.</span></div>}/>}
        {videoSrc&&<details className="story-image-guide"><summary>Ver imagens do exercício</summary><ExerciseFrames exercise={activeExercise} gender={gender} className="story-exercise-frames" fallback={<p>Sem imagens cadastradas.</p>}/></details>}
        <div className="story-media-overlay"><span>Exercício {step.exerciseIndex+1} de {exercises.length}</span>{activeExercise.notes&&<p>{activeExercise.notes}</p>}</div>
      </section>

      <section className="story-exercise-body">
        <div className="story-exercise-title"><div><span className="eyebrow">Série {step.setNumber} de {currentExerciseSetCount}</span><h1>{activeExercise.name}</h1></div>{saved[step.key]&&<span className="story-saved"><Check size={16}/> Salva</span>}</div>
        <p className="story-prescription-line">{activeExercise.reps} reps prescritas · {activeExercise.restSeconds||0}s de descanso{activeExercise.lastPerformance?` · Última série: ${activeExercise.lastPerformance.weight} kg × ${activeExercise.lastPerformance.reps} reps`:activeExercise.lastWeight!=null?` · Última carga: ${activeExercise.lastWeight} kg`:''}</p>

        <div className="story-input-grid">
          <label><span>Carga <small>kg</small></span><input inputMode="decimal" type="number" step="0.5" value={drafts[step.key]?.weight??''} onChange={e=>updateDraft(step.key,'weight',e.target.value)}/></label>
          <label><span>Repetições</span><input inputMode="numeric" type="number" value={drafts[step.key]?.reps??''} onChange={e=>updateDraft(step.key,'reps',e.target.value)}/></label>
        </div>

        <button className="story-note-toggle" onClick={()=>setShowNote(v=>!v)}>{showNote?'Ocultar observação':'Adicionar observação'} <ChevronDown size={16} className={showNote?'rotate':''}/></button>
        {showNote&&<textarea className="story-set-note" value={drafts[step.key]?.notes??''} onChange={e=>updateDraft(step.key,'notes',e.target.value)} placeholder="Dor, dificuldade, ajuste de execução..."/>}

        <button className="story-primary story-complete-set" disabled={busy===step.key} onClick={completeSet}>{busy===step.key?'Salvando...':saved[step.key]?'Salvar alterações':'Concluir série'} <Check size={19}/></button>
        <div className="story-navigation"><button disabled={currentStep===0} onClick={previousStep}><ChevronLeft size={18}/> Anterior</button><span>{currentStep+1}/{totalSets}</span><button disabled={currentStep>=steps.length-1} onClick={nextStep}>Pular <SkipForward size={17}/></button></div>
      </section>
    </main>:<main className="story-summary"><h2>Nenhuma série encontrada.</h2></main>}
  </div>
}
