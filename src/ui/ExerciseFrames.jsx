import React,{useState} from 'react'
import { exerciseImageChoices } from '../lib/visual-profile.js'
export function ExerciseFrames({exercise,gender='neutral',className='',fallback=null}){
  const choices=exerciseImageChoices(exercise,gender)
  const key=JSON.stringify(choices)
  return <FramePair key={key} choices={choices} name={exercise?.name||'exercício'} className={className} fallback={fallback}/>
}
function FramePair({choices,name,className,fallback}){
  const [index,setIndex]=useState(0)
  const pair=choices[index]
  if(!pair)return fallback
  const fail=()=>setIndex(i=>i===index?i+1:i)
  return <div className={'atlas-exercise-frames '+className}>
    <img key={pair.imageUrl} className="external-exercise-image" src={pair.imageUrl} alt={'Posição inicial de '+name} loading="lazy" onError={fail}/>
    {pair.imageEndUrl&&<img key={pair.imageEndUrl+'-end'} className="external-exercise-image" src={pair.imageEndUrl} alt={'Posição final de '+name} loading="lazy" onError={fail}/>}
  </div>
}
