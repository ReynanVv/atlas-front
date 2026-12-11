import React from 'react'
import { AnalyticsPanel } from '../analytics/AnalyticsPanel.jsx'
export function StudentProgress({token}){
  return <div className="page-stack"><section className="page-heading"><span className="eyebrow">Evolução</span><h1>Seu progresso</h1><p>Acompanhe suas marcas, frequência e desempenho em cada exercício.</p></section><AnalyticsPanel token={token}/></div>
}
