import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { apiRequest, readStoredSession, storeSession } from '../lib/api.js'
import { removeExerciseSelection, toggleExerciseSelection } from '../lib/selection.js'
import {useFeedback} from '../ui/FeedbackProvider.jsx'
import AuthScreen from '../ui/AuthScreen.jsx'
import LoadingStatus from '../ui/LoadingStatus.jsx'
import { Logo } from '../ui/Brand.jsx'
import { InviteOnboarding } from '../auth/InviteOnboarding.jsx'
import { Topbar } from '../layout/Topbar.jsx'
import { SideNav, BottomNav } from '../layout/Navigation.jsx'
import { StudentHome } from '../student/StudentHome.jsx'
import { WorkoutExecution } from '../workouts/WorkoutExecution.jsx'
import { StudentHistory } from '../student/StudentHistory.jsx'
import { StudentProgress } from '../student/StudentProgress.jsx'
import { Messages } from '../messages/Messages.jsx'
import { AccountPage } from '../account/AccountPage.jsx'
import { PublicTrainers } from '../student/PublicTrainers.jsx'
import { TrainerReviews } from '../trainer/TrainerReviews.jsx'
import { TrainerDashboard } from '../trainer/TrainerDashboard.jsx'
import { Students } from '../trainer/Students.jsx'
import { StudentDetail } from '../trainer/StudentDetail.jsx'
import { ExerciseLibrary } from '../workouts/ExerciseLibrary.jsx'
import { Workouts } from '../workouts/Workouts.jsx'
import { TemplateBuilder, WorkoutBuilder } from '../workouts/WorkoutBuilder.jsx'

export function AppShell({ darkMode, onToggleTheme }) {
  const feedback=useFeedback()
  const inviteToken = new URLSearchParams(window.location.search).get('invite')
  const emptyBackend={invitations:[],students:[],workouts:[],availability:[],exercises:[],templates:[],progress:null,dashboard:null,publicTrainers:[]}
  const [token,setToken]=useState('')
  const [user,setUser]=useState(null)
  const [restoringSession,setRestoringSession]=useState(true)
  const [restoreError,setRestoreError]=useState(false)
  const [restoreAttempt,setRestoreAttempt]=useState(0)
  const sessionVersion=useRef(0)
  const [page,setPage]=useState('home')
  const [backend,setBackend]=useState(emptyBackend)
  const [backendError,setBackendError]=useState('')
  const [loadedScope,setLoadedScope]=useState('')
  const backendRequest=useRef(0)
  const [selectedStudentId,setSelectedStudentId]=useState('')
  const [selectedWorkoutId,setSelectedWorkoutId]=useState('')
  const [selectedTemplateId,setSelectedTemplateId]=useState('')
  const [selectedPrescriptionId,setSelectedPrescriptionId]=useState('')
  const [exerciseSelection,setExerciseSelection]=useState([])
  const [builderSeedExercises,setBuilderSeedExercises]=useState([])
  const [trainersInitialTab,setTrainersInitialTab]=useState('')
  useEffect(()=>{if(page!=='builder'&&builderSeedExercises.length)setBuilderSeedExercises([])},[page,builderSeedExercises.length])
  useEffect(()=>{if(page!=='trainers'&&trainersInitialTab)setTrainersInitialTab('')},[page,trainersInitialTab])

  const scopeFor=(sessionToken, account)=>JSON.stringify([sessionToken,account.id,account.role])
  const backendScope=token&&user?scopeFor(token,user):''
  const backendReady=loadedScope===backendScope
  const usesBackend=!['account','messages','reviews','library'].includes(page)
  const profile = user?.role === 'trainer' ? 'trainer' : 'student'

  const refreshBackend = async (nextToken = token, nextUser = user) => {
    if (!nextToken || !nextUser) return
    const request=++backendRequest.current
    const scope=scopeFor(nextToken,nextUser)
    setBackendError('')
    try {
      if (nextUser.role === 'trainer') {
        const [invitations, studentsData, workouts, exercises, templates, dashboard] = await Promise.all([
          apiRequest('/invitations',{token:nextToken}),
          apiRequest('/trainer/students',{token:nextToken}),
          apiRequest('/workouts',{token:nextToken}),
          apiRequest('/exercises',{token:nextToken}),
          apiRequest('/templates',{token:nextToken}),
          apiRequest('/trainer/dashboard',{token:nextToken}),
        ])
        if(request!==backendRequest.current)return
        setBackend({ invitations, students:studentsData, workouts, availability:[], exercises, templates, progress:null, dashboard, publicTrainers:[] })
      } else {
        const [invitations, availabilityData, workouts, progress, publicTrainers] = await Promise.all([
          apiRequest('/invitations',{token:nextToken}),
          apiRequest('/availability',{token:nextToken}),
          apiRequest('/workouts',{token:nextToken}),
          apiRequest('/progress/me',{token:nextToken}),
          apiRequest('/trainers/public',{token:nextToken}),
        ])
        if(request!==backendRequest.current)return
        setBackend({ invitations, students:[], workouts, availability:availabilityData.days || [], exercises:[], templates:[], progress, dashboard:null, publicTrainers })
      }
      setLoadedScope(scope)
    } catch (e) {
      if(request===backendRequest.current)setBackendError(e.message)
    }
  }

  useEffect(()=>{
    let cancelled=false
    const version=sessionVersion.current
    const current=()=>!cancelled&&version===sessionVersion.current
    const restore=async()=>{
      setRestoreError(false)
      const session=readStoredSession()
      if(!current())return
      if(!session?.token){setRestoringSession(false);return}
      if(session.user){
        setToken(session.token);setUser(session.user)
        setPage(session.user.role==='trainer'?'dashboard':'home');setRestoringSession(false)
      }
      try{
        const {user:account}=await apiRequest('/me',{token:session.token})
        if(!current())return
        storeSession(session.token,account);setToken(session.token);setUser(account)
        if(session.user?.role!==account.role)setPage(account.role==='trainer'?'dashboard':'home')
        setRestoringSession(false)
      }catch(error){
        if(!current())return
        if(error.status===401||error.status===403){
          backendRequest.current++;storeSession('');setUser(null);setToken('');setRestoringSession(false)
        }else if(!session.user)setRestoreError(true)
      }
    }
    restore();return()=>{cancelled=true}
  },[restoreAttempt])

  useEffect(()=>{refreshBackend()},[token,user?.id,user?.role])

  useEffect(()=>{
    if(!token || !user) return
    const refresh=()=>refreshBackend()
    const onVisibility=()=>{if(document.visibilityState==='visible')refresh()}
    window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',onVisibility)
    return()=>{window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',onVisibility)}
  },[token,user?.id,user?.role])

  const handleLogin=(nextToken,nextUser)=>{
    const version=++sessionVersion.current
    setRestoringSession(false)
    backendRequest.current+=1;setLoadedScope('');setBackendError('')
    storeSession(nextToken,nextUser);setToken(nextToken);setUser(nextUser);setBackend(emptyBackend)
    setPage(nextUser.role==='trainer'?'dashboard':'home')
    apiRequest('/me',{token:nextToken}).then(data=>{
      if(version===sessionVersion.current&&data?.user){
        storeSession(nextToken,data.user)
        setUser(data.user)
        setPage(data.user.role==='trainer'?'dashboard':'home')
        refreshBackend(nextToken,data.user)
      }
    }).catch(()=>{})
  }

  const handleUserChange=nextUser=>{
    sessionVersion.current++;storeSession(token,nextUser)
    if(nextUser.role!==user.role){
      setLoadedScope('');setBackend(emptyBackend)
    }
    setUser(nextUser);setSelectedStudentId('');setSelectedWorkoutId('');setSelectedPrescriptionId('');setSelectedTemplateId('');setExerciseSelection([]);setBuilderSeedExercises([])
    setPage(nextUser.role==='trainer'?'dashboard':'home')
    refreshBackend(token,nextUser)
  }

  const openStudent=id=>{setSelectedStudentId(id);setPage('studentDetail')}
  const openWorkout=(id,prescriptionId='')=>{setSelectedWorkoutId(id);setSelectedPrescriptionId(prescriptionId);setPage('workout')}
  const openBuilder=(templateId='')=>{setSelectedTemplateId(templateId);setSelectedWorkoutId('');setBuilderSeedExercises([]);setPage('builder')}
  const editWorkout=id=>{setSelectedTemplateId('');setSelectedWorkoutId(id);setBuilderSeedExercises([]);setPage('builder')}
  const useSelectionInWorkout=items=>{if(!items.length)return;setSelectedTemplateId('');setSelectedWorkoutId('');setBuilderSeedExercises(items);setExerciseSelection([]);setPage('builder')}

  const logout=async(all=false)=>{
    const currentToken=token
    const revokeAll=all===true
    const performedFirst=currentToken==='cookie-session'||revokeAll
    if(performedFirst&&currentToken){
      try{await apiRequest(revokeAll?'/auth/logout-all':'/auth/logout',{token:currentToken,method:'POST'})}
      catch(e){if(e.status!==401){feedback.warning('Sessão não encerrada','Não foi possível revogar a sessão. Tente novamente.');return}}
    }
    sessionVersion.current++
    backendRequest.current+=1;setLoadedScope('');setBackendError('')
    storeSession('');setToken('');setUser(null);setBackend(emptyBackend)
    setSelectedStudentId('');setSelectedWorkoutId('');setSelectedPrescriptionId('');setSelectedTemplateId('');setExerciseSelection([]);setBuilderSeedExercises([]);setPage('home')
    if(currentToken&&!performedFirst)try{await apiRequest('/auth/logout',{token:currentToken,method:'POST'})}catch{feedback.warning('Sessão encerrada neste dispositivo','Não foi possível confirmar a revogação no servidor. O token expira automaticamente.')}
  }

  const isAuthSurface = Boolean(inviteToken || restoringSession || !token || !user)
  useLayoutEffect(()=>{
    const color = isAuthSurface ? '#0B1526' : (darkMode ? '#101822' : '#f7f8fa')
    document.documentElement.dataset.surface = isAuthSurface ? 'auth' : 'app'
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', color)
  },[isAuthSurface, darkMode])

  if(inviteToken)return <InviteOnboarding key={inviteToken} inviteToken={inviteToken} onComplete={handleLogin}/>
  if(restoringSession)return <div className="auth-screen session-restore-screen"><div className="session-restore-card"><Logo/><span className="eyebrow">Atlas</span>{restoreError?<><p>Não foi possível conectar ao Atlas.</p><button className="auth-primary auth-submit" onClick={()=>setRestoreAttempt(n=>n+1)}>Tentar novamente</button></>:<LoadingStatus>Restaurando sua sessão…</LoadingStatus>}</div></div>
  if(!token||!user)return <AuthScreen onEnter={handleLogin}/>

  let content
  if(page==='account'){
    content=<AccountPage darkMode={darkMode} onToggleTheme={onToggleTheme} user={user} token={token} onUserChange={handleUserChange} onLogout={logout}/>
  }else if(profile==='student'){
    content=page==='home'?<StudentHome setPage={setPage} token={token} user={user} backend={backend} refreshBackend={refreshBackend} onOpenWorkout={openWorkout} onFindTrainers={()=>{setTrainersInitialTab('discover');setPage('trainers')}}/>:
      page==='trainers'?<PublicTrainers setPage={setPage} token={token} backend={backend} refreshBackend={refreshBackend} initialTab={trainersInitialTab}/>:
      page==='workout'?<WorkoutExecution gender={user.visualGender} setPage={setPage} token={token} workout={backend.workouts.find(w=>w.id===selectedWorkoutId)||null} initialPrescriptionId={selectedPrescriptionId} refreshBackend={refreshBackend}/>:
      page==='history'?<StudentHistory backend={backend}/>:
      page==='progress'?<StudentProgress gender={user.visualGender} token={token} userId={user.id}/>:
      <Messages token={token} backend={backend}/>
  }else{
    content=page==='dashboard'?<TrainerDashboard setPage={setPage} user={user} token={token} backend={backend} onOpenStudent={openStudent}/>:
      page==='students'?<Students setPage={setPage} token={token} backend={backend} refreshBackend={refreshBackend} onOpenStudent={openStudent}/>:
      page==='studentDetail'?<StudentDetail key={selectedStudentId} userId={user.id} setPage={setPage} backend={backend} studentId={selectedStudentId} token={token} refreshBackend={refreshBackend}/>:
      page==='library'?<ExerciseLibrary gender={user.visualGender} setPage={setPage} token={token} selection={exerciseSelection} onToggleSelection={(ex,src)=>setExerciseSelection(current=>toggleExerciseSelection(current,ex,src))} onRemoveSelection={key=>setExerciseSelection(current=>removeExerciseSelection(current,key))} onClearSelection={()=>setExerciseSelection([])} onConfirmSelection={useSelectionInWorkout}/>:
      page==='workouts'?<Workouts setPage={setPage} backend={backend} token={token} refreshBackend={refreshBackend} onOpenBuilder={openBuilder} onEditWorkout={editWorkout}/>:
      page==='reviews'?<TrainerReviews token={token}/>:
      page==='templateBuilder'?<TemplateBuilder gender={user.visualGender} setPage={setPage} token={token} backend={backend} refreshBackend={refreshBackend}/>:
      page==='builder'?<WorkoutBuilder gender={user.visualGender} setPage={setPage} token={token} backend={backend} refreshBackend={refreshBackend} initialTemplateId={selectedTemplateId} initialWorkoutId={selectedWorkoutId} initialExercises={builderSeedExercises}/>:
      <Messages trainer token={token} backend={backend}/>
  }

  const immersiveWorkout=profile==='student'&&page==='workout'
  return <div className={`app-shell ${immersiveWorkout?'workout-immersive-shell':''}`}>
    {!immersiveWorkout&&<Topbar profile={profile} page={page} setPage={setPage} user={user} token={token} onUserChange={handleUserChange} onGoHome={()=>setPage(profile==='trainer'?'dashboard':'home')} onOpenReviews={()=>setPage('reviews')} onOpenAccount={()=>setPage('account')}/>}
    {!immersiveWorkout&&<SideNav profile={profile} page={page} setPage={setPage}/>}
    <main key={page} className={immersiveWorkout?'app-main workout-immersive-main':'app-main'}>{usesBackend&&!backendReady
      ? backendError
        ? <section className="panel loading-retry">
          <div className="app-error-banner" role="alert">{backendError}</div>
          <button className="secondary-btn" onClick={()=>refreshBackend()}>Tentar novamente</button>
        </section>
        : <LoadingStatus variant="dashboard">Carregando seus dados…</LoadingStatus>
      : <>{usesBackend&&backendError&&<div className="app-error-banner" role="alert">{backendError}</div>}{content}</>}</main>
    {!immersiveWorkout&&<BottomNav profile={profile} page={page} setPage={setPage} onCreateWorkout={()=>openBuilder('')} onCreateTemplate={()=>setPage('templateBuilder')}/>}
  </div>
}

