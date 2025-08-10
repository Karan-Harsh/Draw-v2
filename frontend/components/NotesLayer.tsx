"use client"
import StickyNote from './StickyNote'
import { useNotesStore } from '../store/notesStore'

export default function NotesLayer() {
  const { notes, updateNote } = useNotesStore(s => ({ notes: s.notes, updateNote: s.updateNote }))
  return (
    <div className="absolute inset-0">
      {notes.map(n => (
        <StickyNote key={n.id} note={n} onChange={updateNote} />
      ))}
    </div>
  )
}
