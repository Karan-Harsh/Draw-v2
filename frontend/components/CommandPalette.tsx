"use client"
import { useEffect, useState } from 'react'

const shortcuts = [
  { key: 'p', label: 'Pen' },
  { key: 'e', label: 'Eraser' },
  { key: 'z', label: 'Undo', meta: true },
  { key: 'Z', label: 'Redo', meta: true, shift: true },
]

export default function CommandPalette() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!open) return null
  return (
    <div className="fixed inset-0 bg-black/40 grid place-items-center">
      <div className="w-full max-w-lg rounded-xl bg-white p-4 shadow-xl">
        <h3 className="text-sm text-gray-500 mb-2">Shortcuts</h3>
        <ul className="grid gap-2">
          {shortcuts.map(s => (
            <li key={s.key} className="flex justify-between border rounded-md px-3 py-2">
              <span>{s.label}</span>
              <span className="text-xs bg-gray-100 rounded px-1.5 py-0.5">
                {(s.meta ? '⌘' : '') + (s.shift ? '⇧' : '') + s.key.toUpperCase()}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
