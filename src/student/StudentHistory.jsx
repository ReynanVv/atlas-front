import React from 'react'
import { initialsOf } from '../lib/format.js'
import { Avatar } from '../ui/Brand.jsx'
import { Badge } from '../ui/StatCards.jsx'

export function StudentHistory({ backend }) {
  const sessions=backend.progress?.sessions || []
  const workouts=backend.workouts || []
  const trainerByWorkout=new Map(workouts.map(w=>[w.id,{name:w.trainerName,avatar:w.trainerAvatarUrl}]))
  return <div className="page-stack"><section className="page-heading"><span className="eyebrow">Histórico</span><h1>Seus treinos anteriores</h1><p>Todas as sessões concluídas no Atlas.</p></section>
    <section className="panel no-pad"><div className="history-list">{sessions.length?[...sessions].reverse().map(item=>{const trainer=trainerByWorkout.get(item.workoutId)||{};return <div className="history-row" key={item.id}><div className="history-date">{new Date(item.completedAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'}).toUpperCase()}</div><div className="history-main"><strong>{item.workoutName}</strong><small><Avatar initials={initialsOf(trainer.name)} size="xs" src={trainer.avatar}/>{trainer.name||'Treinador'} · volume {Math.round(Number(item.volume||0)).toLocaleString('pt-BR')}</small>{item.notes&&<span className="history-note">{item.notes}</span>}</div><Badge tone="green">Realizado</Badge></div>}):<div className="empty-state">Nenhum treino concluído ainda.</div>}</div></section>
  </div>
}
