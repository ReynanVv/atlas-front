import React from 'react'
import { Star } from 'lucide-react'

export function RatingSummary({ average = 0, count = 0, compact = false }) {
  const value=Number(average||0)
  return <div className={`rating-summary ${compact?'compact':''}`}>
    <Star size={compact?14:17} fill={count?'currentColor':'none'}/>
    <strong>{count?value.toFixed(1):'—'}</strong>
    <span>{count?`(${count})`:'Sem avaliações'}</span>
  </div>
}

export function RatingInput({ value, onChange, disabled = false }) {
  return <div className="rating-input" role="radiogroup" aria-label="Nota do professor">
    {[1,2,3,4,5].map(star=><button key={star} type="button" disabled={disabled} className={star<=value?'active':''} onClick={()=>onChange(star)} aria-label={`${star} estrela${star===1?'':'s'}`}><Star size={27} fill={star<=value?'currentColor':'none'}/></button>)}
  </div>
}
