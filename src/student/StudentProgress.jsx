import React from 'react'
import { Activity, CalendarDays, Dumbbell, LineChart, Trophy } from 'lucide-react'
import { StatCard } from '../ui/StatCards.jsx'

export function StudentProgress({ backend }) {
  const progress=backend.progress || {summary:{completedWorkouts:0,workoutsLast30Days:0,totalVolume:0,maxWeight:0},sessions:[],exercises:[]}
  const summary=progress.summary || {}
  const sessions=progress.sessions || []
  const maxVolume=Math.max(1,...sessions.map(s=>Number(s.volume||0)))
  return <div className="page-stack"><section className="page-heading"><span className="eyebrow">Evolução</span><h1>Seu progresso em números</h1><p>Carga máxima, volume e frequência calculados a partir das séries registradas.</p></section>
    <div className="stats-grid">
      <StatCard icon={Trophy} label="Treinos concluídos" value={summary.completedWorkouts||0} detail="total"/>
      <StatCard icon={CalendarDays} label="Últimos 30 dias" value={summary.workoutsLast30Days||0} detail="treinos"/>
      <StatCard icon={Dumbbell} label="Carga máxima" value={`${Number(summary.maxWeight||0).toFixed(1)} kg`} detail="maior série registrada"/>
      <StatCard icon={Activity} label="Volume total" value={Math.round(Number(summary.totalVolume||0)).toLocaleString('pt-BR')} detail="kg × repetições"/>
    </div>
    <section className="panel"><div className="panel-head"><div><h3>Volume por treino</h3><p>Volume real de cada sessão concluída.</p></div><LineChart size={20}/></div>{sessions.length?<div className="progress-bars">{sessions.slice(-12).map(s=><div className="progress-bar-row" key={s.id}><span>{new Date(s.completedAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'})}</span><div><i style={{width:`${Math.max(4,Number(s.volume||0)/maxVolume*100)}%`}}></i></div><strong>{Math.round(Number(s.volume||0)).toLocaleString('pt-BR')}</strong></div>)}</div>:<div className="empty-state compact-empty">Conclua treinos e registre séries para gerar o gráfico.</div>}</section>
    <section className="panel"><div className="panel-head"><div><h3>Melhores cargas por exercício</h3><p>Baseado nas séries concluídas.</p></div><Dumbbell size={20}/></div>{progress.exercises?.length?<div className="progress-exercise-list">{progress.exercises.map(ex=><div key={ex.name}><strong>{ex.name}</strong><span>{Number(ex.maxWeight||0).toFixed(1)} kg</span><small>{ex.sessions} treino(s) · volume {Math.round(Number(ex.volume||0)).toLocaleString('pt-BR')}</small></div>)}</div>:<div className="empty-state compact-empty">Ainda não há dados de carga.</div>}</section>
  </div>
}
