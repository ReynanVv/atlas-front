import MfaSettings from './MfaSettings.jsx'
import React, { useEffect, useState } from 'react'
import { Check, Lock, LogOut, Upload, UsersRound } from 'lucide-react'
import { apiRequest, fileToDataUrl } from '../lib/api.js'
import { initialsOf } from '../lib/format.js'
import { useActionError, useFeedback } from '../ui/FeedbackProvider.jsx'
import { Avatar } from '../ui/Brand.jsx'
import { VISUAL_GENDERS,visualGender } from '../lib/visual-profile.js'

export function AccountPage({ user, token, onUserChange, onLogout, darkMode, onToggleTheme }) {
  const [name,setName]=useState(user?.name||'')
  const [image,setImage]=useState('')
  const [gender,setGender]=useState(visualGender(user?.visualGender))
  const [trainerPublic,setTrainerPublic]=useState(Boolean(user?.trainerPublic))
  const [busy,setBusy]=useState(false)
  const setError=useActionError()
  const feedback=useFeedback()
  const hasTrainer=(user?.profiles||[]).includes('trainer')
  const trimmedName=name.trim()
  const hasChanges=trimmedName!==(user?.name||'').trim()||Boolean(image)||gender!==visualGender(user?.visualGender)||(hasTrainer&&trainerPublic!==Boolean(user?.trainerPublic))
  const canSave=Boolean(trimmedName)&&hasChanges&&!busy

  useEffect(()=>{setName(user?.name||'');setTrainerPublic(Boolean(user?.trainerPublic));setGender(visualGender(user?.visualGender));setImage('')},[user?.id,user?.name,user?.trainerPublic,user?.visualGender])

  const chooseAvatar=async file=>{
    if(!file)return
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)){setError('Selecione uma imagem.');return}
    if(file.size>1024*1024){setError('A foto deve ter no máximo 1 MB.');return}
    try{setImage(await fileToDataUrl(file));setError('')}catch(e){setError(e.message)}
  }

  const save=async()=>{
    if(!canSave)return
    setBusy(true);setError('')
    try{
      const data=await apiRequest('/me',{token,method:'PATCH',body:{
        name:trimmedName,
        visualGender:gender,
        ...(image?{avatarUrl:image}:{}),
        ...(hasTrainer?{trainerPublic}:{})
      }})
      onUserChange(data.user)
      setImage('')
      feedback.success('Conta atualizada','Suas alterações foram salvas.',{key:'account-saved'})
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }

  const saveButton=<button type="button" className="primary-btn profile-save-btn" disabled={!canSave} onClick={save}><Check size={16}/> {busy?'Salvando...':'Salvar alterações'}</button>

  return <div className="page-stack account-page">
    <section className="page-heading"><span className="eyebrow">Conta</span><h1>Ajustes</h1><p>Gerencie seus dados, visibilidade e acesso ao Atlas.</p></section>
    <button type="button" role="switch" aria-checked={darkMode} className="panel theme-setting" onClick={onToggleTheme}><strong>Modo escuro</strong><span className="theme-switch" aria-hidden="true" /></button>
    <div className={hasTrainer?'profile-page-grid':'profile-page-grid single'}>
      <section className="panel profile-main-card">
        <div className="profile-page-photo"><Avatar initials={initialsOf(name)} size="lg" src={image||user?.avatarUrl}/><label className="secondary-btn compact"><Upload size={16}/> Alterar foto<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>chooseAvatar(e.target.files?.[0])}/></label></div>
        <div className="form-grid"><label className="span-2"><span>Nome</span><input value={name} onChange={e=>setName(e.target.value)} /></label><label className="span-2"><span>E-mail</span><input value={user?.email||''} disabled /></label><label className="span-2"><span>Gênero para personalização visual</span><select value={gender} onChange={e=>setGender(e.target.value)}>{VISUAL_GENDERS.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select><small className="visual-profile-help">Personaliza as ilustrações dos exercícios e do mapa muscular. Não altera seus treinos ou métricas.</small></label></div>
        {!hasTrainer&&<div className="profile-save-footer">{saveButton}</div>}
      </section>
      {hasTrainer&&<section className="panel visibility-card"><div className="panel-head"><div><h3>Visibilidade como treinador</h3><p>Escolha como novos alunos podem encontrar você.</p></div>{trainerPublic?<UsersRound size={20}/>:<Lock size={20}/>}</div>
        <button type="button" className={trainerPublic?'visibility-option active':'visibility-option'} onClick={()=>setTrainerPublic(true)}><UsersRound size={19}/><div><strong>Público</strong><span>Seu perfil aparece para alunos no Atlas e eles podem enviar uma solicitação de vínculo.</span></div>{trainerPublic&&<Check size={18}/>}</button>
        <button type="button" className={!trainerPublic?'visibility-option active':'visibility-option'} onClick={()=>setTrainerPublic(false)}><Lock size={19}/><div><strong>Privado</strong><span>Novos alunos entram somente pelo seu link de convite.</span></div>{!trainerPublic&&<Check size={18}/>}</button>
      </section>}
    </div>
    {hasTrainer&&<div className="profile-save-row">{saveButton}</div>}
    <MfaSettings token={token}/>
    <section className="panel account-session-card">
      <div><h3>Sessão</h3><p>Encerre seu acesso neste dispositivo.</p></div>
      <button className="danger-outline-btn account-logout-btn" onClick={()=>onLogout()}><LogOut size={17}/> Sair da conta</button>
      <button className="secondary-btn" onClick={()=>onLogout(true)}>Encerrar todas as sessões</button>
    </section>
  </div>
}

