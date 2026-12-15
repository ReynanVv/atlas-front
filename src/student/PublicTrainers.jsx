import React, { useEffect, useState } from 'react'
import { Check, Clock3, Lock, MessageCircle, Search, Send, Star, UserPlus, UsersRound, X } from 'lucide-react'
import { apiRequest } from '../lib/api.js'
import { initialsOf } from '../lib/format.js'
import { useActionError, useFeedback } from '../ui/FeedbackProvider.jsx'
import LoadingStatus from '../ui/LoadingStatus.jsx'
import { Avatar } from '../ui/Brand.jsx'
import { RatingSummary, RatingInput } from '../ui/Rating.jsx'
import { Badge } from '../ui/StatCards.jsx'

export function PublicTrainers({ setPage, token, backend, refreshBackend, initialTab = '' }) {
  const [tab,setTab]=useState(initialTab||'mine')
  const [tabInitialized,setTabInitialized]=useState(Boolean(initialTab))
  const [query,setQuery]=useState('')
  const [offset,setOffset]=useState(0)
  const [hasMore,setHasMore]=useState(true)
  const [busy,setBusy]=useState('')
  const [loading,setLoading]=useState(true)
  const setError=useActionError()
  const [linkedTrainers,setLinkedTrainers]=useState([])
  const [trainers,setTrainers]=useState(backend.publicTrainers||[])
  const [requestTrainer,setRequestTrainer]=useState(null)
  const [requestMessage,setRequestMessage]=useState('')
  const [profileTrainer,setProfileTrainer]=useState(null)
  const [profileData,setProfileData]=useState(null)
  const [profileLoading,setProfileLoading]=useState(false)
  const [reviewRating,setReviewRating]=useState(0)
  const [reviewComment,setReviewComment]=useState('')
  const feedback=useFeedback()
  const q=query.trim().toLowerCase()
  const activeList=tab==='mine'?linkedTrainers:trainers
  const filtered=activeList.filter(t=>!q||(t.name+' '+(t.email||'')).toLowerCase().includes(q))

  const loadTrainers=async()=>{
    setLoading(true);setError('')
    try{
      const [linkedList,publicList]=await Promise.all([
        apiRequest('/trainers/linked',{token}),
        apiRequest('/trainers/public',{token})
      ])
      setLinkedTrainers(linkedList)
      setTrainers(publicList);setOffset(publicList.length);setHasMore(publicList.length===100)
      if(!tabInitialized){
        setTab(linkedList.length?'mine':'discover')
        setTabInitialized(true)
      }
    }
    catch(e){setError(e.message)}
    finally{setLoading(false)}
  }

  useEffect(()=>{loadTrainers()},[token])

  const loadMore=async()=>{
    setLoading(true)
    try {const next=await apiRequest('/trainers/public?offset='+offset,{token});setTrainers(current=>[...new Map([...current,...next].map(t=>[t.id,t])).values()]);setOffset(offset+next.length);setHasMore(next.length===100)}
    catch(e){setError(e.message)}finally{setLoading(false)}
  }

  const openRequest=trainer=>{
    setRequestTrainer(trainer)
    setRequestMessage('')
    setError('')
  }

  const sendRequest=async()=>{
    if(!requestTrainer)return
    setBusy(requestTrainer.id);setError('')
    try{
      const trainerName=requestTrainer.name
      const trainerId=requestTrainer.id
      await apiRequest(`/trainers/${trainerId}/request`,{
        token,method:'POST',body:{message:requestMessage.trim()}
      })
      setRequestTrainer(null)
      setRequestMessage('')
      await Promise.all([refreshBackend(),loadTrainers()])
      feedback.success('Solicitação enviada',`Agora ${trainerName} precisa aceitar o vínculo.`,{key:`trainer-request:${trainerId}`})
    }catch(e){setError(e.message)}finally{setBusy('')}
  }

  const openProfile=async trainer=>{
    setProfileTrainer(trainer);setProfileData(null);setProfileLoading(true);setError('')
    try{
      const data=await apiRequest(`/trainers/${trainer.id}/public-profile`,{token})
      setProfileData(data)
      setReviewRating(Number(data.myReview?.rating||0))
      setReviewComment(data.myReview?.comment||'')
    }catch(e){setError(e.message);setProfileTrainer(null)}
    finally{setProfileLoading(false)}
  }

  const saveReview=async()=>{
    if(!profileTrainer||!reviewRating)return
    setBusy('review');setError('')
    try{
      await apiRequest(`/trainers/${profileTrainer.id}/review`,{token,method:'PUT',body:{rating:reviewRating,comment:reviewComment}})
      const data=await apiRequest(`/trainers/${profileTrainer.id}/public-profile`,{token})
      setProfileData(data)
      setReviewRating(Number(data.myReview?.rating||0))
      setReviewComment(data.myReview?.comment||'')
      await loadTrainers()
      feedback.success('Avaliação salva','Sua nota agora faz parte da média pública do professor.',{key:'trainer-review-saved'})
    }catch(e){setError(e.message)}finally{setBusy('')}
  }

  return <div className="page-stack">
    <section className="page-heading">
      <span className="eyebrow">{tab==='mine'?'Acompanhamento':'Descobrir'}</span>
      <h1>Professores</h1>
      <p>{tab==='mine'?'Acompanhe seus treinadores vinculados, veja perfis, avalie e mande mensagem.':'Compare avaliações, conheça os perfis públicos e envie uma solicitação de vínculo.'}</p>
    </section>

    <div className="workouts-switch" role="tablist" aria-label="Seções de professores">
      <button type="button" role="tab" aria-selected={tab==='mine'} className={tab==='mine'?'active':''} onClick={()=>setTab('mine')}>
        <span>Meus professores</span><em>{linkedTrainers.length}</em>
      </button>
      <button type="button" role="tab" aria-selected={tab==='discover'} className={tab==='discover'?'active':''} onClick={()=>setTab('discover')}>
        <span>Descobrir</span><em>{trainers.length}</em>
      </button>
    </div>

    <div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={tab==='mine'?'Buscar nos meus professores':'Buscar professor público'}/>{query&&<button type="button" className="search-clear-btn" aria-label="Limpar busca" onClick={()=>setQuery('')}><X size={15}/></button>}</div>
    {loading?<LoadingStatus variant="list" className="panel">Carregando professores…</LoadingStatus>:filtered.length?<div className="trainer-directory">{filtered.map(t=>{
      const pending=t.requestStatus==='pending'
      return <article className="panel trainer-public-card" key={t.id}>
        <button type="button" className="trainer-public-main" onClick={()=>openProfile(t)}>
          <Avatar initials={initialsOf(t.name)} size="lg" src={t.avatarUrl}/>
          <div>
            <h3>{t.name}</h3>
            {t.email&&<p>{t.email}</p>}
            <RatingSummary average={t.ratingAverage} count={t.ratingCount} compact/>
            <div className="trainer-badges-row">
              <Badge tone={t.linked?'green':'light'}>{t.linked?'Vinculado':pending?'Solicitação pendente':'Perfil público'}</Badge>
              {tab==='mine'&&typeof t.workoutCount==='number'&&<Badge tone="light">{t.workoutCount} {t.workoutCount===1?'treino':'treinos'}</Badge>}
            </div>
          </div>
        </button>
        <div className="trainer-public-actions">
          <button type="button" className="text-btn" onClick={()=>openProfile(t)}>Ver perfil</button>
          {tab==='mine'
            ? <button type="button" className="secondary-btn" onClick={()=>setPage?.('messages')}><MessageCircle size={15}/> Mensagem</button>
            : <button type="button" className={t.linked||pending?'secondary-btn':'primary-btn'} disabled={t.linked||pending||busy===t.id} onClick={()=>openRequest(t)}>{t.linked?<><Check size={16}/> Vinculado</>:pending?<><Clock3 size={16}/> Aguardando</>:<><UserPlus size={16}/> Solicitar vínculo</>}</button>}
        </div>
      </article>
    })}</div>:<section className="panel workouts-empty">
      <span className="workouts-empty-icon" aria-hidden="true"><UsersRound size={24}/></span>
      <h3>{tab==='mine'?(linkedTrainers.length?'Nenhum professor encontrado':'Você ainda não tem professor vinculado'):'Nenhum professor encontrado'}</h3>
      <p>{tab==='mine'?(linkedTrainers.length?'Tente outro nome na busca.':'Aceite o link de convite de um treinador ou solicite vínculo em Descobrir.'):'Você ainda pode entrar por um link de convite de um treinador privado.'}</p>
      {tab==='mine'&&!linkedTrainers.length&&<button type="button" className="primary-btn" onClick={()=>setTab('discover')}>Explorar professores</button>}
    </section>}

    {tab==='discover'&&hasMore&&!loading&&<button className="secondary-btn" onClick={loadMore}>Carregar mais professores</button>}
    {requestTrainer&&<div className="modal-backdrop" onClick={()=>busy!==requestTrainer.id&&setRequestTrainer(null)}><div className="standard-modal trainer-request-modal" onClick={e=>e.stopPropagation()}>
      <button className="modal-close" disabled={busy===requestTrainer.id} onClick={()=>setRequestTrainer(null)}><X size={18}/></button>
      <Avatar initials={initialsOf(requestTrainer.name)} size="lg" src={requestTrainer.avatarUrl}/>
      <h2>Solicitar vínculo com {requestTrainer.name}</h2>
      <p>O professor receberá sua solicitação e poderá aceitar ou recusar. O vínculo só será criado depois do aceite.</p>
      <label className="field-label">Mensagem opcional</label>
      <textarea maxLength={600} value={requestMessage} onChange={e=>setRequestMessage(e.target.value)} placeholder="Ex.: Olá! Gostaria de treinar com você para melhorar minha força e condicionamento."/>
      <small className="helper-text request-char-count">{requestMessage.length}/600</small>
      <button className="primary-btn full" disabled={busy===requestTrainer.id} onClick={sendRequest}>{busy===requestTrainer.id?'Enviando...':'Enviar solicitação'} <Send size={17}/></button>
    </div></div>}

    {profileTrainer&&<div className="modal-backdrop" onClick={()=>busy!=='review'&&setProfileTrainer(null)}><div className="trainer-profile-modal" onClick={e=>e.stopPropagation()}>
      <button className="modal-close" disabled={busy==='review'} onClick={()=>setProfileTrainer(null)}><X size={18}/></button>
      {profileLoading?<LoadingStatus variant="list">Carregando perfil…</LoadingStatus>:profileData&&<>
        <section className="trainer-profile-hero"><Avatar initials={initialsOf(profileData.trainer.name)} size="lg" src={profileData.trainer.avatarUrl}/><div><span className="eyebrow">{profileData.trainer.trainerPublic?'Perfil público':'Seu professor'}</span><h2>{profileData.trainer.name}</h2><RatingSummary average={profileData.trainer.ratingAverage} count={profileData.trainer.ratingCount}/></div></section>
        <section className="trainer-review-section"><div className="panel-head"><div><h3>Avaliações dos alunos</h3><p>Notas de alunos que já concluíram sessões com este professor.</p></div></div>
          {profileData.reviews.length?<div className="public-review-list">{profileData.reviews.map(review=><article key={review.id}><div className="public-review-head"><Avatar initials={initialsOf(review.studentName)} size="sm" src={review.studentAvatarUrl}/><div><strong>{review.studentName}</strong><div className="review-stars">{[1,2,3,4,5].map(star=><Star key={star} size={13} fill={star<=review.rating?'currentColor':'none'}/>)}</div></div><small>{new Date(review.updatedAt||review.createdAt).toLocaleDateString('pt-BR')}</small></div>{review.comment&&<p>{review.comment}</p>}</article>)}</div>:<div className="empty-state compact-empty">Este professor ainda não recebeu avaliações.</div>}
        </section>
        {profileData.eligibleToReview?<section className="trainer-own-review"><h3>{profileData.myReview?'Editar sua avaliação':'Avaliar professor'}</h3><p>Sua avaliação aparece na média pública.</p><RatingInput value={reviewRating} onChange={setReviewRating} disabled={busy==='review'}/><textarea maxLength={1000} value={reviewComment} onChange={e=>setReviewComment(e.target.value)} placeholder="Comentário opcional sobre o acompanhamento"/><div className="review-form-footer"><small>{reviewComment.length}/1000</small><button className="primary-btn" disabled={!reviewRating||busy==='review'} onClick={saveReview}>{busy==='review'?'Salvando...':profileData.myReview?'Atualizar avaliação':'Publicar avaliação'} <Star size={16}/></button></div></section>:<div className="review-eligibility-note"><Lock size={16}/><span>Você poderá avaliar este professor depois de concluir pelo menos uma sessão prescrita por ele.</span></div>}
      </>}
    </div></div>}
  </div>
}

