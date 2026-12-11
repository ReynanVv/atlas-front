import React from 'react'
import atlasLogo from '../img/logo.png'

export function Logo({ compact = false }) {
  return <div className={`logo ${compact ? 'compact' : ''}`}>
    <img className="logo-image" src={atlasLogo} alt="Atlas"/>
  </div>
}

export function Avatar({ initials = 'AS', size = 'md', src = '' }) {
  return <div className={`avatar avatar-${size}`}>{src?<img src={src} alt="" />:initials}</div>
}
