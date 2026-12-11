import React from 'react'
import { dateLabel } from './format.js'
export function TrainingCalendar({calendar}){
  const first=calendar[0]?.date
  const offset=first?(new Date(first+'T12:00:00').getDay()+6)%7:0
  return <div className="analytics-calendar" role="list" aria-label="Calendário de treinos">{['S','T','Q','Q','S','S','D'].map((label,i)=><span className="weekday" key={'w'+i} aria-hidden="true">{label}</span>)}{Array.from({length:offset},(_,i)=><span className="calendar-spacer" key={'s'+i} aria-hidden="true"/>)}{calendar.map(d=><span role="listitem" key={d.date} className={d.count?'trained':''} title={dateLabel(d.date)+': '+d.count+' sessões'} aria-label={dateLabel(d.date)+': '+d.count+' sessões'}>{Number(d.date.slice(-2))}</span>)}</div>
}
