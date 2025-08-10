import { create } from 'zustand'
import { nanoid } from 'nanoid'

export interface DrawingEvent {
  id: string
  type: 'pen' | 'eraser' | 'undo' | 'redo'
  coordinates: Array<{ x: number; y: number }>
  properties: {
    color: string
    thickness: number
    timestamp: number
  }
  userId?: string
}

interface BoardState {
  strokes: DrawingEvent[]
  currentStroke: DrawingEvent | null
  tool: 'pen' | 'eraser'
  color: string
  thickness: number
  startStroke: (point: { x: number; y: number }) => void
  continueStroke: (point: { x: number; y: number }) => void
  endStroke: () => DrawingEvent | null
  setRemoteStroke: (event: DrawingEvent) => void
}

export const useBoardStore = create<BoardState>((set, get) => ({
  strokes: [],
  currentStroke: null,
  tool: 'pen',
  color: '#1f2937',
  thickness: 3,
  startStroke: (point) => {
    const { tool, color, thickness } = get()
    const id = nanoid(12)
    const newStroke: DrawingEvent = {
      id,
      type: tool,
      coordinates: [point],
      properties: { color, thickness, timestamp: Date.now() },
    }
    set({ currentStroke: newStroke })
  },
  continueStroke: (point) => {
    const { currentStroke } = get()
    if (!currentStroke) return
    currentStroke.coordinates.push(point)
    set({ currentStroke: { ...currentStroke } })
  },
  endStroke: () => {
    const { currentStroke, strokes } = get()
    if (!currentStroke) return null
    const finished = currentStroke
    set({ strokes: [...strokes, finished], currentStroke: null })
    return finished
  },
  setRemoteStroke: (event) => {
    const { strokes } = get()
    set({ strokes: [...strokes, event] })
  },
}))
