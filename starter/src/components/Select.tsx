import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import './Select.css'

type SelectOption = { value: string; label: string }
type SelectProps = {
  label: string
  value: string
  options: readonly SelectOption[]
  onChange: (value: string) => void
}

/** Select-only combobox: keyboard focus stays on the trigger while browsing options. */
export function Select({ label, value, options, onChange }: SelectProps) {
  const id = useId()
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef({ text: '', time: 0 })
  const [open, setOpen] = useState(false)
  const selectedIndex = options.findIndex((option) => option.value === value)
  const [activeIndex, setActiveIndex] = useState(Math.max(0, selectedIndex))
  const selected = options[selectedIndex]

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  useEffect(() => {
    if (open) document.getElementById(`${id}-option-${activeIndex}`)?.scrollIntoView({ block: 'nearest' })
  }, [open, activeIndex, id])

  function choose(index: number) {
    if (options[index]) onChange(options[index].value)
    setOpen(false)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!options.length) return
    if (event.key === 'Tab') { setOpen(false); return }
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false); return }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (open) choose(activeIndex)
      else { setActiveIndex(Math.max(0, selectedIndex)); setOpen(true) }
      return
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()
      const start = open ? activeIndex : Math.max(0, selectedIndex)
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
        : !open ? start : Math.max(0, Math.min(options.length - 1, start + (event.key === 'ArrowDown' ? 1 : -1)))
      setActiveIndex(next)
      setOpen(true)
      return
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault()
      const now = Date.now()
      const text = (now - searchRef.current.time < 700 ? searchRef.current.text : '') + event.key.toLowerCase()
      searchRef.current = { text, time: now }
      const query = [...text].every((character) => character === text[0]) ? text[0] : text
      const match = options.findIndex((option) => option.label.toLowerCase().startsWith(query))
      if (match >= 0) { setActiveIndex(match); setOpen(true) }
    }
  }

  return (
    <div className="ui-select" ref={rootRef} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false)
    }}>
      <span className="ui-select-label" id={`${id}-label`}>{label}</span>
      <button
        type="button"
        className="ui-select-trigger"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        aria-labelledby={`${id}-label ${id}-value`}
        aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined}
        disabled={!options.length}
        onClick={() => { setActiveIndex(Math.max(0, selectedIndex)); setOpen(!open) }}
        onKeyDown={handleKeyDown}
      >
        <span className="ui-select-value" id={`${id}-value`}>{selected?.label ?? 'Choose an option'}</span>
        <svg className="ui-select-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && (
        <div className="ui-select-menu" id={`${id}-listbox`} role="listbox" aria-labelledby={`${id}-label`}>
          {options.map((option, index) => (
            <div
              id={`${id}-option-${index}`}
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              className={`ui-select-option${index === activeIndex ? ' is-active' : ''}`}
              onPointerMove={() => setActiveIndex(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              <span>{option.label}</span>
              {option.value === value && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
