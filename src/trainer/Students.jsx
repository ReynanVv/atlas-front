import React, { useEffect, useState } from 'react'
import { Check, ChevronDown, ChevronRight, MoreHorizontal, Search, Share2, UsersRound, X } from 'lucide-react'
import { apiRequest } from '../lib/api.js'
import { initialsOf } from '../lib/format.js'
import { useActionError, useFeedback } from '../ui/FeedbackProvider.jsx'
import { Avatar } from '../ui/Brand.jsx'
import { Badge } from '../ui/StatCards.jsx'

export function Students({ setPage, token, backend, refreshBackend, onOpenStudent }) {
  const [invite, setInvite] = useState(false)
  const [busy,setBusy]=useState(false)
  const [requestBusy,setRequestBusy]=useState('')
  const setError=useActionError()
  const [inviteResult,setInviteResult]=useState(null)
  const [linkRequests,setLinkRequests]=useState([])
  const feedback=useFeedback()
  const linkedStudents=backend.students || []

  const loadRequests=async()=>{
    try{setLinkRequests(await apiRequest('/trainer/link-requests',{token}))}
    catch(e){setError(e.message)}
  }
  useEffect(()=>{loadRequests()},[token])

  const sendInvite=async()=>{
    setBusy(true);setError('')
    try{
      const result=await apiRequest('/invitations',{token,method:'POST'})
      setInviteResult(result)
      await refreshBackend()
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }

  const respondRequest=async(request,decision)=>{
    setRequestBusy(request.id);setError('')
    try{
      await apiRequest(`/trainer/link-requests/${request.id}/${decision}`,{token,method:'POST'})
      await Promise.all([loadRequests(),refreshBackend()])
      if(decision==='accept')feedback.success('Solicitação aceita',`${request.studentName} agora está vinculado a você.`,{key:`request-accepted:${request.id}`})
      else feedback.info('Solicitação recusada',`A solicitação de ${request.studentName} foi encerrada.`,{key:`request-rejected:${request.id}`})
    }catch(e){setError(e.message)}finally{setRequestBusy('')}
  }

  return <div className="page-stack">
    <section className="page-heading action-heading">
      <div><span className="eyebrow">Gestão de alunos</span><h1>Seus alunos</h1><p>Solicitações, convites, disponibilidade e treinos dos seus alunos.</p></div>
      <button className="primary-btn" onClick={()=>setInvite(true)}><Share2 size={18}/> Convidar aluno</button>
    </section>

    {linkRequests.length>0&&<section className="panel link-request-panel">
      <div className="panel-head"><div><h3>Solicitações de vínculo</h3><p>Alunos que encontraram seu perfil público e querem treinar com você.</p></div><Badge tone="light">{linkRequests.length}</Badge></div>
      <div className="link-request-list">{linkRequests.map(request=><article className="link-request-row" key={request.id}>
        <Avatar initials={initialsOf(request.studentName)} size="md" src={request.studentAvatarUrl}/>
        <div className="link-request-copy"><strong>{request.studentName}</strong><small>{request.studentEmail}</small>{request.message&&<p>“{request.message}”</p>}<span>{new Date(request.createdAt).toLocaleString('pt-BR')}</span></div>
        <div className="link-request-actions"><button className="secondary-btn compact" disabled={requestBusy===request.id} onClick={()=>respondRequest(request,'reject')}>Recusar</button><button className="primary-btn compact" disabled={requestBusy===request.id} onClick={()=>respondRequest(request,'accept')}>{requestBusy===request.id?'Processando...':'Aceitar'}</button></div>
      </article>)}</div>
    </section>}

    <div className="toolbar"><div className="search-box"><Search size={18}/><input placeholder="Buscar aluno"/></div><button className="filter">Todos <ChevronDown size={15}/></button></div>

    {linkedStudents.length ? <div className="student-card-grid">{linkedStudents.map((st)=><article className="student-card clickable" key={st.id} onClick={()=>onOpenStudent(st.id)}>
      <div className="student-card-top"><Avatar initials={initialsOf(st.name)} src={st.avatarUrl}/><div><h3>{st.name}</h3><p>{st.email}</p></div><button onClick={e=>e.stopPropagation()}><MoreHorizontal size={19}/></button></div>
      <div className="student-kpis">
        <div><span>Disponibilidade</span><strong>{st.availability?.length || 0} dias</strong></div>
        <div><span>Treinos</span><strong>{st.workoutCount || 0}</strong></div>
        <div><span>Status</span><strong>Vinculado</strong></div>
      </div>
      <div className="routine-days mini-routine">{['D','S','T','Q','Q','S','S'].map((d,i)=><span key={i} className={st.availability?.includes(i)?'active':''}>{d}</span>)}</div>
      <div className="student-actions"><button onClick={(e)=>{e.stopPropagation();onOpenStudent(st.id)}}>Abrir perfil</button><button onClick={(e)=>{e.stopPropagation();setPage('builder')}}>Criar treino <ChevronRight size={15}/></button></div>
    </article>)}</div> : <section className="panel empty-state">
      <UsersRound size={30}/><h3>Nenhum aluno vinculado ainda</h3><p>Compartilhe um convite ou aceite uma solicitação enviada pelo seu perfil público.</p>
    </section>}

    {invite && <div className="modal-backdrop" onClick={()=>setInvite(false)}><div className="standard-modal invite-modal" onClick={e=>e.stopPropagation()}>
      <button className="modal-close" onClick={()=>setInvite(false)}><X size={18}/></button>
      <div className="modal-icon"><Share2 size={23}/></div><h2>Convidar novo aluno</h2>
      {!inviteResult ? <>
        <p>Gere um link e compartilhe com quem você quiser convidar. O aluno cria uma conta ou entra no Atlas depois de abrir o link.</p>
        <div className="generic-invite-preview"><Share2 size={22}/><div><strong>Convite sem e-mail</strong><span>Qualquer pessoa com o link poderá aceitá-lo uma única vez.</span></div></div>
        <button className="primary-btn full" disabled={busy} onClick={sendInvite}>{busy?'Gerando link...':'Gerar link de convite'} <Share2 size={17}/></button>
      </> : <>
        <div className="invite-link-success"><Check size={20}/><div><strong>Convite pronto</strong><span>Compartilhe o link com o aluno. Ele poderá criar uma conta ou entrar em uma já existente.</span></div></div>
        <label className="field-label">Link de convite</label>
        <div className="copy-link official-invite-link"><span>{inviteResult.inviteUrl}</span><button onClick={async()=>{try{await navigator.clipboard.writeText(inviteResult.inviteUrl);feedback.success('Link copiado','O convite está na área de transferência.',{key:'invite-copied'})}catch{feedback.error('Não foi possível copiar','Copie o link manualmente.',{key:'invite-copy-error'})}}}>Copiar</button></div>
        <div className="invite-link-actions">
          <button className="primary-btn full" onClick={async()=>{
            if(navigator.share){
              try{await navigator.share({title:'Convite Atlas',text:'Você foi convidado para treinar pelo Atlas.',url:inviteResult.inviteUrl})}catch{}
            }else{
              try{await navigator.clipboard.writeText(inviteResult.inviteUrl);feedback.success('Link copiado','O convite está na área de transferência.',{key:'invite-copied'})}catch{feedback.error('Não foi possível copiar','Copie o link manualmente.',{key:'invite-copy-error'})}
            }
          }}><Share2 size={17}/> Compartilhar convite</button>
          <button className="secondary-btn full" onClick={()=>setInviteResult(null)}>Gerar outro convite</button>
        </div>
        <small className="helper-text">O link expira em {inviteResult.expiresInDays || 7} dias.</small>
      </>}
    </div></div>}
  </div>
}
