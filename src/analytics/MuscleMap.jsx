import React from 'react'
import { visualGender } from '../lib/visual-profile.js'
const regions={
  chest:/peitoral/i,shoulder:/deltoide|supraespinal/i,arm:/bíceps|braquial|braquiorradial/i,triceps:/tríceps/i,
  abdomen:/abdom|oblíquo/i,back:/dorsal|romboide|trapézio|eretores/i,glutes:/glúteo/i,
  thigh:/quadríceps|adutor|tensor/i,hamstring:/isquiotibiais/i,calf:/gastrocnêmio|sóleo|panturrilha/i
}
const shapes={
  neutral:{torso:'M-7 28 L-8 36 -28 41 -33 62 -25 85 -20 111 -24 130 0 139 24 130 20 111 25 85 33 62 28 41 8 36 7 28Z',upper:1,lower:1,waist:1},
  male:{torso:'M-8 28 L-10 36 -32 41 -37 62 -27 85 -20 111 -23 130 0 139 23 130 20 111 27 85 37 62 32 41 10 36 8 28Z',upper:1.12,lower:.96,waist:1},
  female:{torso:'M-6 28 L-7 36 -24 41 -28 62 -22 85 -16 106 -27 126 0 139 27 126 16 106 22 85 28 62 24 41 7 36 6 28Z',upper:.88,lower:1.12,waist:.82}
}
const color='var(--analytics-muscle-neutral)'
export function MuscleMap({muscles=[],gender='neutral'}){
  const shape=shapes[visualGender(gender)]
  const hasData=muscles.some(m=>Number(m.primary)>0||Number(m.secondary)>0)
  const score=name=>Math.max(0,...muscles.filter(m=>regions[name].test(m.name)).map(m=>Number(m.primary||0)+Number(m.secondary||0)))
  const max=Math.max(1,...Object.keys(regions).map(score))
  const paint=(name,label,d)=><path d={d} fill={score(name)?'var(--analytics-accent)':color} fillOpacity={score(name)?0.25+0.75*score(name)/max:1} stroke="var(--line)" strokeWidth="1.1"><title>{label}: até {score(name)} séries associadas a um músculo</title></path>
  return <div className="analytics-muscle-map"><svg viewBox="0 0 320 245" role="img" aria-label={hasData?"Mapa esquemático anterior e posterior da distribuição de séries.":"Mapa muscular anterior e posterior sem séries registradas; todas as regiões neutras."}>
    {[false,true].map((back,i)=><g key={i} transform={'translate('+(80+i*160)+',8)'}>
      <ellipse cx="0" cy="13" rx="12" ry="15" fill={color} stroke="var(--line)"/>
      <path d={shape.torso} fill={color} stroke="var(--line)"/>
      {[-1,1].map(side=><g key={side} transform={'scale('+side+',1)'}>
        <g transform={'scale('+shape.upper+',1)'}>
          {paint('shoulder','Ombros','M24 41 Q37 40 41 58 L35 72 23 65Z')}
          {paint(back?'triceps':'arm',back?'Tríceps':'Bíceps','M35 67 L43 91 35 98 25 72Z')}
          <path d="M35 98 L43 92 47 115 42 130 35 126 34 115Z" fill={color} stroke="var(--line)"/>
          {paint(back?'back':'chest',back?'Costas':'Peitoral',back?'M1 38 L19 39 24 50 18 77 3 92Z':'M1 40 L20 39 24 48 23 63 2 65Z')}
        </g>
        <g transform={'scale('+shape.waist+',1)'}>{paint(back?'back':'abdomen',back?'Região lombar':'Abdômen','M2 66 L17 67 17 91 18 109 2 110Z')}</g>
        <g transform={'scale('+shape.lower+',1)'}>
          {back&&paint('glutes','Glúteos','M2 110 Q23 103 23 126 L2 135Z')}
          {paint(back?'hamstring':'thigh',back?'Posteriores de coxa':'Quadríceps','M2 132 L23 126 24 154 17 179 5 177 0 149Z')}
          {paint('calf','Panturrilha','M5 177 L17 179 17 195 11 214 2 214 2 195Z')}
          <path d="M2 214 L11 214 19 220 2 223 -2 220Z" fill={color} stroke="var(--line)"/>
        </g>
      </g>)}
      <text x="0" y="235" textAnchor="middle" fill="currentColor" fontSize="11">{back?'Posterior':'Anterior'}</text>
    </g>)}
  </svg><small className="analytics-help">{hasData?"Quanto mais forte a cor, maior o número de séries associadas a um músculo da região. Não indica volume ideal.":"Sem destaque muscular neste período."}</small></div>
}
