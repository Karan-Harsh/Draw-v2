import { create } from 'zustand'
import { nanoid } from 'nanoid'
import type { StickyNoteData } from '../components/StickyNote'

interface NotesState {
  notes: StickyNoteData[]
  addNote: (color: StickyNoteData['color']) => void
  updateNote: (note: StickyNoteData) => void
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  addNote: (color) => {
    const id = nanoid(12)
    const newNote: StickyNoteData = { id, x: 200, y: 200, width: 180, height: 140, color, text: '' }
    set({ notes: [...get().notes, newNote] })
  },
  updateNote: (note) => {
    const updated = get().notes.map(n => n.id === note.id ? note : n)
    set({ notes: updated })
  },
}))
