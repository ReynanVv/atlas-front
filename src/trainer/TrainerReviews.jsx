import React, { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { apiRequest } from '../lib/api.js'
import { initialsOf } from '../lib/format.js'
import { useActionError } from '../ui/FeedbackProvider.jsx'
import LoadingStatus from '../ui/LoadingStatus.jsx'
import { Avatar } from '../ui/Brand.jsx'

export function TrainerReviews({ token }) {
  const [data,setData]=useState({summary:{ratingAverage:0,ratingCount:0,distribution:{}},reviews:[]})
  const [filter,setFilter]=useState('all')
  const [loading,setLoading]=useState(true)
  const setError=useActionError()

  const load=async()=>{
    setLoading(true);setError('')
    try{setData(await apiRequest('/trainer/reviews',{token}))}
    catch(e){setError(e.message)}
    finally{setLoading(false)}
  }

  useEffect(()=>{load()},[token])

  const summary=data.summary||{ratingAverage:0,ratingCount:0,distribution:{}}
  const reviews=data.reviews||[]
  const visible=filter==='all'?reviews:reviews.filter(review=>String(review.rating)===filter)
  const maxCount=Math.max(1,...[1,2,3,4,5].map(star=>Number(summary.distribution?.[star]||0)))

  return <div className="page-stack trainer-reviews-page">
    <section className="page-heading"><span className="eyebrow">Reputação</span><h1>Avaliações recebidas</h1><p>Acompanhe a percepção dos alunos que já concluíram sessões com você.</p></section>

    {loading?<LoadingStatus variant="list" className="panel">Carregando avaliações…</LoadingStatus>:<>
      <div className="trainer-review-summary-grid">
        <section className="panel trainer-rating-overview">
          <span className="eyebrow">Nota geral</span>
          <div className="trainer-rating-score">{summary.ratingCount?Number(summary.ratingAverage||0).toFixed(1):'—'}</div>
          <div className="trainer-rating-stars" aria-label={summary.ratingCount?`Nota média ${Number(summary.ratingAverage||0).toFixed(1)} de 5`:'Sem avaliações'}>
            {[1,2,3,4,5].map(star=><Star key={star} size={22} fill={star<=Math.round(Number(summary.ratingAverage||0))?'currentColor':'none'}/>)}
          </div>
          <strong>{summary.ratingCount||0} avaliação{summary.ratingCount===1?'':'ões'}</strong>
        </section>

        <section className="panel trainer-rating-distribution">
          <div className="panel-head"><div><h3>Distribuição das notas</h3><p>Quantidade de avaliações por estrela.</p></div></div>
          <div className="rating-distribution-list">{[5,4,3,2,1].map(star=>{
            const count=Number(summary.distribution?.[star]||0)
            const width=summary.ratingCount?Math.max(count?5:0,count/maxCount*100):0
            return <div className="rating-distribution-row" key={star}><span>{star} <Star size={13} fill="currentColor"/></span><div><i style={{width:`${width}%`}}></i></div><strong>{count}</strong></div>
          })}</div>
        </section>
      </div>

      <section className="panel trainer-reviews-list-panel">
        <div className="panel-head trainer-reviews-head"><div><h3>Comentários dos alunos</h3><p>{visible.length} resultado{visible.length===1?'':'s'} exibido{visible.length===1?'':'s'}.</p></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todas as notas</option>{[5,4,3,2,1].map(star=><option value={String(star)} key={star}>{star} estrela{star===1?'':'s'}</option>)}</select></div>
        {visible.length?<div className="trainer-received-review-list">{visible.map(review=><article className="trainer-received-review" key={review.id}>
          <div className="trainer-received-review-head"><Avatar initials={initialsOf(review.studentName)} size="md" src={review.studentAvatarUrl}/><div><strong>{review.studentName}</strong><small>{review.studentEmail}</small></div><div className="trainer-received-review-meta"><div className="review-stars">{[1,2,3,4,5].map(star=><Star key={star} size={14} fill={star<=review.rating?'currentColor':'none'}/>)}</div><span>{new Date(review.updatedAt||review.createdAt).toLocaleDateString('pt-BR')}</span></div></div>
          {review.comment?<p>{review.comment}</p>:<p className="muted-review-comment">O aluno deixou apenas a nota.</p>}
        </article>)}</div>:<div className="empty-state compact-empty"><Star size={28}/><h3>{reviews.length?'Nenhuma avaliação com essa nota':'Nenhuma avaliação recebida ainda'}</h3><p>{reviews.length?'Escolha outro filtro para visualizar as avaliações.':'Quando um aluno elegível avaliar seu acompanhamento, a avaliação aparecerá aqui.'}</p></div>}
      </section>
    </>}
  </div>
}
