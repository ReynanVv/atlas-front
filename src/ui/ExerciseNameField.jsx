import { useState } from 'react'

export default function ExerciseNameField({ item, library, onName, onSelect, inputProps, hint }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim()
  const query = normalize(item.name)
  const options = library.filter(ex => normalize(ex.name).includes(query)).slice(0, 30)
  const visible = open && options.length > 0
  const listId = 'exercise-options-' + item.id

  function choose(option) {
    onSelect(option)
    setOpen(false)
    setActive(-1)
  }

  function handleKey(event) {
    if (event.key === 'Escape') {
      setOpen(false)
      return
    }
    if (event.key === 'Enter' && visible && options[active]) {
      event.preventDefault()
      choose(options[active])
      return
    }
    if (!options.length || !['ArrowDown', 'ArrowUp'].includes(event.key)) return
    event.preventDefault()
    const next = event.key === 'ArrowDown' ? Math.min(active + 1, options.length - 1) : Math.max(0, active - 1)
    setOpen(true)
    setActive(next)
    requestAnimationFrame(() => document.getElementById(listId + '-' + next)?.scrollIntoView({ block: 'nearest' }))
  }

  return <div className="exercise-name-field">
    <label htmlFor={inputProps.id}>Nome do exercício</label>
    <input
      {...inputProps}
      role="combobox"
      aria-autocomplete="list"
      aria-expanded={visible}
      aria-controls={visible ? listId : undefined}
      aria-activedescendant={visible && options[active] ? listId + '-' + active : undefined}
      autoComplete="off"
      placeholder="Digite o nome do exercício"
      value={item.name}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={handleKey}
      onChange={e => {
        onName(e.target.value)
        setActive(-1)
        setOpen(true)
      }}
    />
    {hint}
    {visible && <div className="exercise-options" role="listbox" aria-label="Sugestões de exercícios" id={listId}>
      {options.map((option, i) => <button
        type="button"
        role="option"
        aria-selected={active === i}
        tabIndex={-1}
        id={listId + '-' + i}
        key={(option.ownerId === null ? 'atlas' : 'personal') + '-' + option.id}
        onMouseDown={e => e.preventDefault()}
        onClick={() => choose(option)}
      >
        {option.name}<small>{option.ownerId === null ? 'Atlas' : 'Pessoal'}</small>
      </button>)}
    </div>}
  </div>
}
