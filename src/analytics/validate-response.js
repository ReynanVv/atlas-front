const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
const list=(value,check)=>Array.isArray(value)&&value.every(check)
const summary=value=>object(value)&&typeof value.sessions==='number'
const point=value=>object(value)&&list(value.sets,object)
const exercise=value=>object(value)&&typeof value.name==='string'&&list(value.points,point)&&value.points.length>0
const student=value=>object(value)&&typeof value.name==='string'&&summary(value.summary)&&list(value.alerts,object)
export function validateAnalyticsResponse(path,data){
  let valid
  if(path.endsWith('/assessments')||path.endsWith('/goals'))valid=list(data,object)
  else if(path==='/trainer/analytics')valid=object(data)&&list(data.students,student)
  else valid=object(data)&&summary(data.summary)&&list(data.exercises,exercise)&&
    list(data.sessions,object)&&list(data.weekly,object)&&list(data.muscles,object)&&list(data.calendar,object)&&list(data.alerts,object)
  if(!valid)throw new Error('A API retornou dados de evolução incompatíveis. A versão do servidor pode estar em atualização. Tente novamente.')
  return data
}
