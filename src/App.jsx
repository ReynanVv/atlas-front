import React, { useLayoutEffect, useState } from 'react'
import { FeedbackProvider } from './ui/FeedbackProvider.jsx'
import { AppShell } from './app/AppShell.jsx'

export default function App() {
  const [darkMode,setDarkMode]=useState(()=>{
    try { return localStorage.getItem('atlas.theme')==='dark' } catch { return false }
  })
  useLayoutEffect(()=>{
    const theme=darkMode ? 'dark' : 'light'
    document.documentElement.dataset.theme=theme
    try { localStorage.setItem('atlas.theme',theme) } catch {}
  },[darkMode])
  return <FeedbackProvider><AppShell darkMode={darkMode} onToggleTheme={()=>setDarkMode(value=>!value)}/></FeedbackProvider>
}
