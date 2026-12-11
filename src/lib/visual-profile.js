export const VISUAL_GENDERS=[['neutral','Neutro / prefiro não informar'],['female','Feminino'],['male','Masculino']]
export const visualGender=value=>VISUAL_GENDERS.some(([key])=>key===value)?value:'neutral'
export function exerciseImageChoices(exercise,gender){
  const variants=exercise?.imageVariants||{}
  const ordered=[variants[visualGender(gender)],variants.neutral,{imageUrl:exercise?.imageUrl,imageEndUrl:exercise?.imageEndUrl}]
  const seen=new Set()
  return ordered.filter(pair=>{
    if(!pair||typeof pair.imageUrl!=='string'||!pair.imageUrl.trim()||seen.has(pair.imageUrl))return false
    seen.add(pair.imageUrl);return true
  }).map(pair=>({imageUrl:pair.imageUrl,imageEndUrl:typeof pair.imageEndUrl==='string'?pair.imageEndUrl:null}))
}
