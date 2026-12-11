import React from 'react'
export function WorkoutFeedback({feeling,setFeeling,load,setLoad}){
  const options=(label,value,setValue,items)=><fieldset className="analytics-feedback"><legend>{label} <small>opcional</small></legend><div className="analytics-feedback-options">{items.map(([key,text])=><button type="button" key={key} aria-pressed={value===key} className={value===key?'selected':''} onClick={()=>setValue(value===key?'':key)}>{text}</button>)}</div></fieldset>
  return <div className="analytics-post-feedback"><p>Compartilhe com o professor como foi a sessão.</p>{options('Como você se sentiu?',feeling,setFeeling,[['tired','Cansado'],['normal','Normal'],['ready','Disposto']])}{options('Como estavam as cargas?',load,setLoad,[['light','Leves'],['adequate','Adequadas'],['hard','Difíceis']])}</div>
}
