"use client"
import { useEffect, useState } from 'react'

export default function NameGate() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('displayName') : ''
    if (!stored) setOpen(true)
  }, [])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40">
      <div className="w-[90%] max-w-sm rounded-xl bg-white p-4 shadow-xl border">
        <h2 className="text-lg font-semibold mb-2">Choose a display name</h2>
        <p className="text-sm text-gray-600 mb-3">This name will appear to others in chat and presence.</p>
        <input
          className="w-full border rounded-md px-3 py-2 mb-3"
          placeholder="e.g. Alex"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { if (name.trim()) { localStorage.setItem('displayName', name.trim()); setOpen(false) } } }}
        />
        <div className="flex justify-end gap-2">
          <button className="px-3 py-1.5 rounded-md bg-primary text-white" onClick={() => { if (name.trim()) { localStorage.setItem('displayName', name.trim()); setOpen(false) } }}>Save</button>
        </div>
      </div>
    </div>
  )
}
