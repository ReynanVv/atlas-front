import {useEffect,useState} from 'react'
import {ShieldCheck,Copy} from 'lucide-react'
import {apiRequest} from '../lib/api.js'
export default function MfaSettings({token}){
  const [status,setStatus]=useState(null),[setup,setSetup]=useState(null),[code,setCode]=useState(''),[recovery,setRecovery]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState('')
  useEffect(()=>{let active=true;apiRequest('/auth/mfa',{token}).then(v=>{if(active)setStatus(v)}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[token])
  const action=async(path,body={})=>{
    setBusy(true);setError('')
    try{
      const result=await apiRequest('/auth/mfa/'+path,{token,method:'POST',body})
      if(path==='setup')setSetup(result)
      else{setSetup(null);setCode('');setStatus(s=>({...s,enabled:result.enabled}));setRecovery(result.recoveryCodes||[])}
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  const copy=async value=>{try{await navigator.clipboard.writeText(value)}catch{setError('Copie o texto manualmente.')}}
  return <section className="panel account-session-card"><div className="page-stack" style={{width:'100%'}}>
    <div className="panel-head"><div><h3>Autenticação em duas etapas</h3><p>Proteja a conta com um aplicativo autenticador.</p></div><ShieldCheck size={22}/></div>
    {error&&<p className="auth-error" role="alert">{error}</p>}
    {!status&&!error&&<p>Carregando…</p>}
    {status&&<p><strong>{status.enabled?'Ativada':'Desativada'}</strong>{!status.recent&&' · Entre novamente para alterar a configuração.'}</p>}
    {recovery.length>0&&<div><h4>Guarde seus códigos de recuperação</h4><p>Eles são exibidos somente agora, e cada código pode ser usado uma única vez.</p><pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{recovery.join('\n')}</pre><button className="secondary-btn" onClick={()=>copy(recovery.join('\n'))}><Copy size={16}/> Copiar códigos</button></div>}
    {setup?<div className="page-stack"><p>Adicione uma conta manualmente no seu autenticador usando esta chave:</p><code style={{overflowWrap:'anywhere'}}>{setup.manualKey}</code><button className="secondary-btn" onClick={()=>copy(setup.manualKey)}>Copiar chave</button><label className="field-label">Código de seis dígitos<input autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={code} onChange={e=>setCode(e.target.value)}/></label><button className="primary-btn" disabled={busy||code.length!==6} onClick={()=>action('confirm',{code})}>Ativar proteção</button><button className="secondary-btn" onClick={()=>{setSetup(null);setCode('')}}>Cancelar</button></div>
    :status?.enabled?<><label className="field-label">Código do autenticador ou de recuperação<input autoComplete="one-time-code" maxLength={24} value={code} onChange={e=>setCode(e.target.value)}/></label><button className="danger-outline-btn" disabled={busy||!status.recent||!code.trim()} onClick={()=>action('disable',{code})}>Desativar proteção</button></>
    :status&&<button className="primary-btn" disabled={busy||!status.recent} onClick={()=>action('setup')}>Configurar autenticação</button>}
  </div></section>
}
