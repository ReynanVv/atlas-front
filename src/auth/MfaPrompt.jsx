import {useState} from 'react'
import {ShieldCheck} from 'lucide-react'
export default function MfaPrompt({onSubmit,onCancel,busy,error}){
  const [code,setCode]=useState('')
  return <form className="auth-form-body" onSubmit={e=>{e.preventDefault();onSubmit(code.trim())}}>
    <div className="auth-form-head"><ShieldCheck size={28}/><h2>Confirme sua identidade</h2><p>Digite o código do aplicativo autenticador ou um código de recuperação.</p></div>
    {error&&<div className="auth-error" role="alert">{error}</div>}
    <label className="field-label" htmlFor="mfa-code">Código de segurança</label>
    <input id="mfa-code" autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={24} required value={code} onChange={e=>setCode(e.target.value)}/>
    <button className="auth-primary auth-submit" disabled={busy||!code.trim()} type="submit">{busy?'Verificando…':'Confirmar acesso'}</button>
    <button className="secondary-btn" type="button" disabled={busy} onClick={onCancel}>Voltar</button>
  </form>
}
