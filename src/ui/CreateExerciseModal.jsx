import React, { useEffect, useState } from 'react'
import { Check, ChevronDown, FileText, Link2, Plus, Upload, Video, X } from 'lucide-react'
import { normalizeVideoUrl } from '../lib/video.js'

const CATEGORY_OPTIONS = ['Força', 'Cardio', 'Mobilidade', 'Funcional']
const MUSCLE_OPTIONS = [
  'Peitoral',
  'Costas',
  'Quadríceps',
  'Posterior',
  'Glúteos',
  'Ombros',
  'Bíceps',
  'Tríceps',
  'Abdômen',
  'Panturrilha',
]
const MAX_VIDEO_BYTES = 8 * 1024 * 1024

function formatFileSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export default function CreateExerciseModal({ busy, onClose, onSubmit }) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Força')
  const [muscleGroups, setMuscleGroups] = useState([])
  const [musclesOpen, setMusclesOpen] = useState(false)
  const [customMuscle, setCustomMuscle] = useState('')
  const [notesOpen, setNotesOpen] = useState(false)
  const [description, setDescription] = useState('')
  const [videoOpen, setVideoOpen] = useState(false)
  const [videoMode, setVideoMode] = useState('file')
  const [videoUrl, setVideoUrl] = useState('')
  const [videoFile, setVideoFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [dragY, setDragY] = useState(0)
  const [dragging, setDragging] = useState(false)
  const dragStartRef = React.useRef(null)

  const onDragStart = (event) => {
    if (busy || event.target.closest('button')) return
    dragStartRef.current = event.clientY
    setDragging(true)
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const onDragMove = (event) => {
    if (dragStartRef.current === null) return
    setDragY(Math.max(0, event.clientY - dragStartRef.current))
  }

  const onDragEnd = () => {
    if (dragStartRef.current === null) return
    const finalY = dragY
    dragStartRef.current = null
    setDragging(false)
    if (finalY > 90 && !busy) {
      onClose()
      return
    }
    setDragY(0)
  }

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !busy) onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [busy, onClose])

  const toggleMuscle = (muscle) => {
    setMuscleGroups((current) =>
      current.includes(muscle) ? current.filter((item) => item !== muscle) : [...current, muscle],
    )
  }

  const addCustomMuscle = () => {
    const cleaned = customMuscle.trim()
    if (!cleaned) return
    if (!muscleGroups.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
      setMuscleGroups((current) => [...current, cleaned])
    }
    setCustomMuscle('')
  }

  const chooseVideoFile = (file) => {
    setFileError('')
    if (!file) { setVideoFile(null); return }
    if (file.size > MAX_VIDEO_BYTES) { setFileError('O vídeo deve ter no máximo 8 MB.'); return }
    setVideoUrl('')
    setVideoFile(file)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!name.trim() || busy) return
    onSubmit({
      name: name.trim(),
      category: category.trim(),
      muscleGroups,
      description: description.trim(),
      videoUrl: videoMode === 'url' ? normalizeVideoUrl(videoUrl) : '',
      videoFile: videoMode === 'file' ? videoFile : null,
    })
  }

  return (
    <div className="modal-backdrop exercise-modal-backdrop" onClick={() => !busy && onClose()}>
      <form
        className={dragging ? 'standard-modal exercise-modal dragging' : 'standard-modal exercise-modal'}
        style={dragY ? { transform: `translateY(${dragY}px)` } : undefined}
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div
          className="exercise-modal-drag-zone"
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
        >
          <div className="exercise-modal-handle" aria-hidden="true"><span /></div>
          <div className="exercise-modal-head">
            <div>
              <h2>Novo exercício</h2>
              <p>Salve na sua biblioteca pessoal.</p>
            </div>
            <button type="button" className="modal-close exercise-modal-close" aria-label="Fechar" disabled={busy} onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="exercise-modal-body">
          <div className="exercise-field">
            <label htmlFor="ex-name">Nome</label>
            <input id="ex-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Supino inclinado com halteres" />
          </div>

          <div className="exercise-field">
            <label>Categoria</label>
            <div className="exercise-segment" role="group" aria-label="Categoria">
              {CATEGORY_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={category === option}
                  className={category === option ? 'active' : ''}
                  onClick={() => setCategory((current) => (current === option ? '' : option))}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="exercise-field">
            <div className="exercise-field-row">
              <span>Grupos musculares</span>
              {muscleGroups.length > 0 && <small>{muscleGroups.length} selecionado{muscleGroups.length > 1 ? 's' : ''}</small>}
            </div>

            <button
              type="button"
              className={musclesOpen ? 'exercise-picker-trigger open' : 'exercise-picker-trigger'}
              aria-expanded={musclesOpen}
              onClick={() => setMusclesOpen((open) => !open)}
            >
              {muscleGroups.length ? (
                <span className="exercise-selected-summary">{muscleGroups.join(', ')}</span>
              ) : (
                <span className="exercise-picker-placeholder">Selecionar músculos (opcional)</span>
              )}
              <ChevronDown size={16} className={musclesOpen ? 'open' : ''} />
            </button>

            {musclesOpen && (
              <div className="exercise-picker-drawer">
                <div className="exercise-muscle-list" role="group" aria-label="Escolher grupos musculares">
                  {MUSCLE_OPTIONS.map((muscle) => {
                    const selected = muscleGroups.includes(muscle)
                    return (
                      <button key={muscle} type="button" aria-pressed={selected} className={selected ? 'active' : ''} onClick={() => toggleMuscle(muscle)}>
                        <span>{muscle}</span>
                        {selected && <Check size={14} />}
                      </button>
                    )
                  })}
                </div>
                <div className="exercise-custom-tag-row">
                  <input
                    value={customMuscle}
                    onChange={(e) => setCustomMuscle(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomMuscle() } }}
                    placeholder="Outro grupo muscular..."
                  />
                  <button type="button" className="secondary-btn compact" disabled={!customMuscle.trim()} onClick={addCustomMuscle}>
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="exercise-optional-stack">
            <div className="exercise-accordion">
              <button type="button" className="exercise-accordion-trigger" aria-expanded={notesOpen} onClick={() => setNotesOpen((open) => !open)}>
                <span><FileText size={15} />{description.trim() ? 'Orientações adicionadas' : 'Orientações de execução'}</span>
                <small>{notesOpen ? 'Ocultar' : 'Opcional'}</small>
              </button>
              {notesOpen && (
                <div className="exercise-accordion-body">
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Ex.: Manter escápulas retraídas e controlar a descida."
                  />
                </div>
              )}
            </div>

            <div className="exercise-accordion">
              <button type="button" className="exercise-accordion-trigger" aria-expanded={videoOpen} onClick={() => setVideoOpen((open) => !open)}>
                <span>
                  <Video size={15} />
                  {videoFile ? videoFile.name : videoUrl.trim() ? 'Link de vídeo salvo' : 'Vídeo demonstrativo'}
                </span>
                <small>{videoOpen ? 'Ocultar' : 'Opcional'}</small>
              </button>
              {videoOpen && (
                <div className="exercise-accordion-body">
                  <div className="exercise-video-tabs" role="tablist">
                    <button type="button" role="tab" aria-selected={videoMode === 'file'} className={videoMode === 'file' ? 'active' : ''} onClick={() => { setVideoMode('file'); setVideoUrl('') }}>
                      <Upload size={14} /> Arquivo
                    </button>
                    <button type="button" role="tab" aria-selected={videoMode === 'url'} className={videoMode === 'url' ? 'active' : ''} onClick={() => { setVideoMode('url'); setVideoFile(null); setFileError('') }}>
                      <Link2 size={14} /> Link
                    </button>
                  </div>

                  {videoMode === 'file' ? (
                    videoFile ? (
                      <div className="exercise-video-selected">
                        <Video size={16} />
                        <div><strong>{videoFile.name}</strong><small>{formatFileSize(videoFile.size)}</small></div>
                        <button type="button" aria-label="Remover vídeo" onClick={() => setVideoFile(null)}><X size={15} /></button>
                      </div>
                    ) : (
                      <label className="video-upload-field exercise-upload-drop">
                        <Upload size={17} />
                        <div><strong>Escolher vídeo</strong><small>MP4, MOV ou WebM · até 8 MB</small></div>
                        <input type="file" accept="video/*" onChange={(e) => chooseVideoFile(e.target.files?.[0] || null)} />
                      </label>
                    )
                  ) : (
                    <input type="text" inputMode="url" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="YouTube, Shorts, Vimeo ou link .mp4" />
                  )}
                  {fileError && <div className="popover-error">{fileError}</div>}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="exercise-modal-footer">
          <button type="submit" className="primary-btn" disabled={!name.trim() || busy}>
            <Check size={16} /> {busy ? 'Salvando...' : 'Salvar exercício'}
          </button>
        </div>
      </form>
    </div>
  )
}
