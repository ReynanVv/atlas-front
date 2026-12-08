import React, { useEffect, useState } from 'react'
import { ArrowRight, ChevronUp, Dumbbell, Trash2, X } from 'lucide-react'

export default function ExerciseSelectionTray({
  items = [],
  confirmLabel = 'Usar no treino',
  floatingOverNav = false,
  onRemove,
  onClear,
  onConfirm,
}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!items.length) setOpen(false)
  }, [items.length])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  if (!items.length) return null

  const count = items.length
  const summary = count === 1 ? '1 exercício na seleção' : `${count} exercícios na seleção`

  return (
    <>
      {open && (
        <>
          <div className="selection-sheet-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            className={floatingOverNav ? 'selection-sheet over-nav' : 'selection-sheet'}
            role="dialog"
            aria-label="Seleção de exercícios"
          >
            <div className="selection-sheet-head">
              <div>
                <strong>Seleção de exercícios</strong>
                <small>{summary}</small>
              </div>
              <div className="selection-sheet-head-actions">
                <button
                  type="button"
                  className="selection-clear-btn"
                  onClick={() => {
                    setOpen(false)
                    onClear?.()
                  }}
                >
                  <Trash2 size={14} /> Limpar
                </button>
                <button
                  type="button"
                  className="bottom-nav-sheet-close"
                  aria-label="Fechar seleção"
                  onClick={() => setOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="selection-sheet-list">
              {items.map((item, index) => (
                <div className="selection-sheet-item" key={item.selectionKey}>
                  <span className="selection-sheet-index">{index + 1}</span>
                  <div>
                    <strong>{item.name}</strong>
                    <small>
                      {item.source === 'external' || item.source === 'wger'
                        ? 'Biblioteca externa'
                        : item.category || 'Biblioteca pessoal'}
                    </small>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remover ${item.name}`}
                    onClick={() => onRemove?.(item.selectionKey)}
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <div
        className={floatingOverNav ? 'selection-tray-bar over-nav' : 'selection-tray-bar'}
        role="region"
        aria-label="Seleção de exercícios"
      >
        <button
          type="button"
          className="selection-tray-summary"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="selection-tray-count">{count}</span>
          <div>
            <strong>{count === 1 ? '1 selecionado' : `${count} selecionados`}</strong>
            <small>{open ? 'Ocultar lista' : 'Ver seleção'}</small>
          </div>
          <ChevronUp size={16} className={open ? 'open' : ''} />
        </button>

        <button
          type="button"
          className="selection-tray-cta"
          onClick={() => {
            setOpen(false)
            onConfirm?.(items)
          }}
        >
          <Dumbbell size={15} />
          <span>{confirmLabel}</span>
          <ArrowRight size={15} />
        </button>
      </div>
    </>
  )
}
