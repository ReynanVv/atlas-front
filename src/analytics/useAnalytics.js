import { useEffect, useState } from 'react'
import { apiRequest } from '../lib/api.js'
import { validateAnalyticsResponse } from './validate-response.js'

export function useAnalytics(token,path,days) {
  const key=path+'?days='+days
  const [state,setState]=useState({key:'',data:null,error:'',loading:true})
  const [attempt,setAttempt]=useState(0)
  useEffect(()=>{
    let cancelled=false
    setState({key,token,data:null,error:'',loading:true})
    apiRequest(key,{token}).then(data=>validateAnalyticsResponse(path,data)).then(data=>{
      if(!cancelled)setState({key,token,data,error:'',loading:false})
    }).catch(e=>{
      if(!cancelled)setState({key,token,data:null,error:e.message,loading:false})
    })
    return ()=>{cancelled=true}
  },[key,path,token,attempt])
  const visible=state.key===key&&state.token===token?state:{data:null,error:'',loading:true}
  return {...visible,retry:()=>setAttempt(n=>n+1)}
}
