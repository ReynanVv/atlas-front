import React, { useEffect, useRef, useState } from 'react'
import { MessageCircle, Send } from 'lucide-react'
import { apiRequest } from '../lib/api.js'
import { initialsOf } from '../lib/format.js'
import { useActionError } from '../ui/FeedbackProvider.jsx'
import LoadingStatus from '../ui/LoadingStatus.jsx'
import { Avatar } from '../ui/Brand.jsx'

export function Messages({ trainer = false, token }) {
  const [contacts,setContacts]=useState([])
  const [contactsLoading,setContactsLoading]=useState(true)
  const conversationRequest=useRef(0)
  const [selectedId,setSelectedId]=useState('')
  const [conversation,setConversation]=useState(null)
  const [draft,setDraft]=useState('')
  const [busy,setBusy]=useState('')
  const setError=useActionError()

  const loadContacts=async()=>{
    try{
      const data=await apiRequest('/messages/contacts',{token})
      setContacts(data)
      if(selectedId && !data.some(c=>c.id===selectedId)){setSelectedId('');setConversation(null)}
    }catch(e){setError(e.message)}
  }
  useEffect(()=>{
    setContactsLoading(true)
    loadContacts().finally(()=>setContactsLoading(false))
  },[token])

  const openContact=async(id)=>{
    const request=++conversationRequest.current
    setSelectedId(id);setConversation(null);setBusy('conversation');setError('')
    try{
      const data=await apiRequest(`/messages/${id}`,{token})
      if(request===conversationRequest.current){setConversation(data);await loadContacts()}
    }catch(e){
      if(request===conversationRequest.current)setError(e.message)
    }finally{
      if(request===conversationRequest.current)setBusy('')
    }
  }

  const sendMessage=async()=>{
    if(!selectedId||!draft.trim()||busy)return
    setBusy('send');setError('')
    try{
      await apiRequest(`/messages/${selectedId}`,{token,method:'POST',body:{body:draft.trim()}})
      setDraft('')
      setConversation(await apiRequest(`/messages/${selectedId}`,{token}))
      await loadContacts()
    }catch(e){setError(e.message)}finally{setBusy('')}
  }

  const activeContact=contacts.find(c=>c.id===selectedId)||null
  const activeContactName=activeContact?.name||(conversation?.contact?.trainerId===selectedId?conversation?.contact?.trainerName:conversation?.contact?.studentName)||''

  return <div className="page-stack chat-page"><section className="page-heading"><span className="eyebrow">Mensagens</span><h1>{trainer?'Converse com seus alunos':'Fale com seus treinadores'}</h1><p>Conversas persistidas no Atlas.</p></section>
    <div className="real-chat-layout">
      <section className="panel chat-contact-panel"><h3>Conversas</h3>{contactsLoading?<LoadingStatus variant="list">Carregando conversas…</LoadingStatus>:contacts.length?<div className="chat-contact-list">{contacts.map(c=><button key={c.id} className={selectedId===c.id?'active':''} disabled={busy==='send'} onClick={()=>openContact(c.id)}><Avatar initials={initialsOf(c.name)} size="sm" src={c.avatarUrl}/><div><strong>{c.name}</strong><small>{c.lastMessage||c.email}</small></div>{c.unreadCount>0&&<span className="chat-unread">{c.unreadCount}</span>}</button>)}</div>:<div className="empty-state compact-empty">Nenhum contato vinculado.</div>}</section>
      <section className="panel conversation-panel">{selectedId?<>{busy==='conversation'&&!conversation?<LoadingStatus variant="conversation">Carregando conversa…</LoadingStatus>:conversation?<><div className="conversation-head"><Avatar initials={initialsOf(activeContactName)} size="sm" src={activeContact?.avatarUrl}/><div><strong>{activeContactName}</strong>{activeContact?.email&&<small>{activeContact.email}</small>}</div></div><div className="conversation-messages">{conversation.messages.length?conversation.messages.map(m=><div key={m.id} className={`chat-bubble ${m.senderId===selectedId?'received':'sent'}`}><span>{m.body}</span><small>{new Date(m.createdAt).toLocaleString('pt-BR')}</small></div>):<div className="empty-state compact-empty">Envie a primeira mensagem.</div>}</div><div className="message-composer"><input value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey)sendMessage()}} placeholder="Escreva uma mensagem"/><button className="send-btn" disabled={!draft.trim()||busy==='send'} aria-label={busy==='send'?'Enviando mensagem':'Enviar mensagem'} onClick={sendMessage}>{busy==='send'?<span className="loading-spinner" aria-hidden="true"/>:<Send size={18}/>}</button></div></>:null}</>:<div className="empty-state"><MessageCircle size={34}/><h3>Selecione uma conversa</h3><p>Escolha um aluno ou treinador ao lado.</p></div>}</section>
    </div>
  </div>
}
