export const MEASURES=[['weight','Peso','kg'],['waist','Cintura','cm'],['hips','Quadril','cm'],['chest','Peitoral','cm'],['arm','Braço','cm'],['thigh','Coxa','cm']]
export const localDate=()=>new Date().toLocaleDateString('sv-SE')
export function mediaFileError(file,kind){
  if(!file)return ''
  const types=kind==='photo'?['image/jpeg','image/png','image/webp']:['video/mp4']
  if(!types.includes(file.type))return kind==='photo'?'Use JPEG, PNG ou WebP.':'Use vídeo MP4.'
  if(file.size>(kind==='photo'?2:5)*1024*1024)return kind==='photo'?'A foto deve ter até 2 MB.':'O vídeo deve ter até 5 MB.'
  return ''
}
