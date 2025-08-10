"use client"
import StickyNote from './StickyNote'
import { useNotesStore } from '../store/notesStore'
import { useEffect } from 'react'
import { useSocket } from '../lib/socket'

export default function NotesLayer() {
  const { notes, updateNote } = useNotesStore(s => ({ notes: s.notes, updateNote: s.updateNote }))
  const { socket } = useSocket()

  useEffect(() => {
    if (!socket) return
    const onNoteCreate = (note: any) => {
      const exists = useNotesStore.getState().notes.some(n => n.id === note.id)
      if (!exists) useNotesStore.setState({ notes: [...useNotesStore.getState().notes, note] })
    }
    const onNoteUpdate = (note: any) => {
      const updated = useNotesStore.getState().notes.map(n => n.id === note.id ? note : n)
      useNotesStore.setState({ notes: updated })
    }
    socket.on('note:create', onNoteCreate)
    socket.on('note:update', onNoteUpdate)
    const onLocalCreate = (e: any) => { socket.emit('note:create', e.detail) }
    window.addEventListener('emit-note-create', onLocalCreate as any)
    return () => {
      socket.off('note:create', onNoteCreate)
      socket.off('note:update', onNoteUpdate)
      window.removeEventListener('emit-note-create', onLocalCreate as any)
    }
  }, [socket])
  return (
    <div className="absolute inset-0">
      {notes.map(n => (
        <StickyNote key={n.id} note={n} onChange={updateNote} />
      ))}
    </div>
  )
}
