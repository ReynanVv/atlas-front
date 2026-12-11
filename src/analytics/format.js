export const metric=(value,unit='')=>value==null?'—':Number(value).toLocaleString('pt-BR',{maximumFractionDigits:1})+unit
export const signed=(value,unit='%')=>value==null?'—':(value>0?'+':'')+metric(value,unit)
export const dateLabel=value=>value?new Date(value.length===10?value+'T12:00:00':value).toLocaleDateString('pt-BR',{day:'2-digit',month:'short'}):'—'
export const FEELING={tired:'Cansado',normal:'Normal',ready:'Disposto'}
export const LOAD={light:'Cargas leves',adequate:'Cargas adequadas',hard:'Dificuldade com as cargas'}
export function csvCell(value){
  let s=String(value??'')
  if(typeof value!=='number'&&/^[\s\u0000-\u001f]*[=+\-@]/.test(s))s="'"+s
  return '"'+s.replace(/"/g,'""')+'"'
}
export function downloadAnalytics(data,name){
  const rows=[['Data','Exercício','Série','Carga realizada (kg)','Repetições realizadas','Carga prescrita (kg)','Repetições prescritas','Observação']]
  for(const e of data.exercises||[])for(const p of e.points||[])for(const s of p.sets||[])rows.push([dateLabel(p.date),e.name,s.number,s.weight,s.reps,s.targetWeight,s.targetReps,s.notes])
  const blob=new Blob(['\ufeff'+rows.map(r=>r.map(csvCell).join(';')).join('\n')],{type:'text/csv;charset=utf-8'})
  const url=URL.createObjectURL(blob),a=document.createElement('a')
  a.href=url;a.download='atlas-'+String(name||'aluno').replace(/[^a-z0-9]+/gi,'-')+'-evolucao.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
