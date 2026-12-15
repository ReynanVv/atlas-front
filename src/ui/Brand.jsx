import React, {useEffect,useState} from 'react'
import {apiBlob,readStoredSession} from '../lib/api.js'
import atlasLogo from '../img/logo.png'

export function Logo({ compact = false }) {
  return <div className={`logo ${compact ? 'compact' : ''}`}>
    <img className="logo-image" src={atlasLogo} alt="Atlas"/>
  </div>
}

export function Avatar({ initials = 'AS', size = 'md', src = '' }) {
  const [photo,setPhoto]=useState('')
  useEffect(()=>{
    let active=true,url=''
    setPhoto('')
    if(typeof src==='string'&&src.startsWith('atlas-avatar:')){
      const id=src.slice(13)
      const token=readStoredSession()?.token
      if(token)apiBlob('/avatars/'+encodeURIComponent(id),token).then(blob=>{
        if(active){url=URL.createObjectURL(blob);setPhoto(url)}
      }).catch(()=>{})
    }else if(typeof src==='string'&&(/^data:image\/(jpeg|png|webp);base64,/.test(src)||/^https:\/\/lh[0-9]+\.googleusercontent\.com\//.test(src)))setPhoto(src)
    return()=>{active=false;if(url)URL.revokeObjectURL(url)}
  },[src])
  return <div className={`avatar avatar-${size}`}>{photo?<img src={photo} alt="" referrerPolicy="no-referrer" />:initials}</div>
}
