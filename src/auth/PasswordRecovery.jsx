import {useState} from 'react'
import {apiRequest} from '../lib/api.js'
import {Logo} from '../ui/Brand.jsx'
export default function PasswordRecovery({onBack}){
  const [email,setEmail]=useState(''),[code,setCode]=useState(''),[password,setPassword]=useState('')
  const [sent,setSent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false)
  const submit=async e=>{
    e.preventDefault();setBusy(true);setError('')
    try{
      const result=await apiRequest('/auth/password-reset',{method:'POST',body:{email,verificationCode:code,password}})
      if(result.verificationRequired)setSent(true)
      if(result.ok)setDone(true)
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  return <main className="auth-screen invite-onboarding"><div className="invite-flow-card">
    <Logo/><h1>Recuperar senha</h1>
    {done?<><p role="status">Senha atualizada. As sessões anteriores foram encerradas.</p><button className="auth-primary" onClick={onBack}>Entrar</button></>:<form className="form-grid" onSubmit={submit}>
      {error&&<p role="alert" className="auth-error">{error}</p>}
      <label className="span-2">E-mail<input type="email" required autoComplete="email" value={email} disabled={sent} onChange={e=>setEmail(e.target.value)}/></label>
      {sent&&<><p className="span-2">Se houver uma conta elegível, você receberá um código de 8 dígitos.</p><label className="span-2">Código<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" required maxLength={8} value={code} onChange={e=>setCode(e.target.value)}/></label><label className="span-2">Nova senha<input type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)}/></label></>}
      <button className="auth-primary span-2" disabled={busy} type="submit">{busy?'Aguarde…':sent?'Alterar senha':'Enviar código'}</button>
      <button type="button" className="secondary-btn span-2" onClick={onBack}>Voltar</button>
    </form>}
  </div></main>
}
