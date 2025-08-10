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

export type ElementType = 'rect' | 'ellipse' | 'line' | 'arrow' | 'text'

export interface BoardElement {
  id: string
  type: ElementType
  x: number
  y: number
  width: number
  height: number
  rotation: number
  style: {
    stroke: string
    strokeWidth: number
    fill?: string | null
  }
  text?: string
  groupId?: string | null
  locked?: boolean
}

interface BoardState {
  strokes: DrawingEvent[]
  currentStroke: DrawingEvent | null
  elements: BoardElement[]
  currentElement: BoardElement | null
  selectedIds: string[]
  tool: 'select' | 'hand' | 'pen' | 'eraser' | 'rect' | 'ellipse' | 'line' | 'arrow' | 'text'
  color: string
  thickness: number
  snap: boolean
  gridSize: number
  setStrokes: (strokes: DrawingEvent[]) => void
  setElements: (elements: BoardElement[]) => void
  setSelected: (id: string | null) => void
  setSelectedMultiple: (ids: string[]) => void
  updateElementById: (id: string, fields: Partial<Omit<BoardElement, 'id' | 'type' | 'style'>> & { style?: Partial<BoardElement['style']> }) => BoardElement | null
  updateElementsByIds: (ids: string[], fields: Partial<Omit<BoardElement, 'id' | 'type' | 'style'>> & { style?: Partial<BoardElement['style']> }) => void
  deleteSelected: () => void
  bringSelectedToFront: () => void
  sendSelectedToBack: () => void
  lockSelected: () => void
  unlockSelected: () => void
  groupSelected: () => void
  ungroupSelected: () => void
  snapshot: () => void
  undo: () => void
  redo: () => void
  startStroke: (point: { x: number; y: number }) => void
  continueStroke: (point: { x: number; y: number }) => void
  endStroke: () => DrawingEvent | null
  setRemoteStroke: (event: DrawingEvent) => void
  startElement: (type: ElementType, at: { x: number; y: number }, style?: Partial<BoardElement['style']>) => void
  updateElement: (to: { x?: number; y?: number; width?: number; height?: number; rotation?: number }) => BoardElement | null
  finishElement: () => BoardElement | null
  setRemoteElement: (el: BoardElement) => void
}

export const useBoardStore = create<BoardState>((set, get) => ({
  strokes: [],
  currentStroke: null,
  elements: [],
  currentElement: null,
  selectedIds: [],
  tool: 'select',
  color: '#1f2937',
  thickness: 3,
  snap: true,
  gridSize: 25,
  // history
  // @ts-ignore store internals
  _undoStack: [] as Array<{ strokes: DrawingEvent[]; elements: BoardElement[] }> ,
  // @ts-ignore store internals
  _redoStack: [] as Array<{ strokes: DrawingEvent[]; elements: BoardElement[] }> ,
  setStrokes: (strokes) => set({ strokes }),
  setElements: (elements) => set({ elements }),
  setSelected: (id) => set({ selectedIds: id ? [id] : [] }),
  setSelectedMultiple: (ids) => set({ selectedIds: ids }),
  snapshot: () => {
    const { strokes, elements } = get()
    const copy = { strokes: JSON.parse(JSON.stringify(strokes)), elements: JSON.parse(JSON.stringify(elements)) }
    // @ts-ignore
    const undo = (get() as any)._undoStack.slice()
    // @ts-ignore
    undo.push(copy)
    set({
      // @ts-ignore
      _undoStack: undo,
      // @ts-ignore
      _redoStack: [],
    } as any)
  },
  undo: () => {
    // @ts-ignore
    const undo = (get() as any)._undoStack.slice()
    if (undo.length === 0) return
    const current = { strokes: get().strokes, elements: get().elements }
    const prev = undo.pop()!
    // @ts-ignore
    const redo = (get() as any)._redoStack.slice()
    redo.push({ strokes: JSON.parse(JSON.stringify(current.strokes)), elements: JSON.parse(JSON.stringify(current.elements)) })
    set({ strokes: prev.strokes, elements: prev.elements, selectedId: null } as any)
    // @ts-ignore
    set({ _undoStack: undo, _redoStack: redo } as any)
  },
  redo: () => {
    // @ts-ignore
    const redo = (get() as any)._redoStack.slice()
    if (redo.length === 0) return
    const current = { strokes: get().strokes, elements: get().elements }
    const next = redo.pop()!
    // @ts-ignore
    const undo = (get() as any)._undoStack.slice()
    undo.push({ strokes: JSON.parse(JSON.stringify(current.strokes)), elements: JSON.parse(JSON.stringify(current.elements)) })
    set({ strokes: next.strokes, elements: next.elements, selectedId: null } as any)
    // @ts-ignore
    set({ _undoStack: undo, _redoStack: redo } as any)
  },
  updateElementById: (id, fields) => {
    const { elements } = get()
    const idx = elements.findIndex(e => e.id === id)
    if (idx < 0) return null
    const current = elements[idx]
    const next: BoardElement = {
      ...current,
      ...fields,
      style: { ...current.style, ...(fields.style || {}) },
    }
    const copy = elements.slice()
    copy[idx] = next
    set({ elements: copy })
    return next
  },
  updateElementsByIds: (ids, fields) => {
    const { elements } = get()
    if (!ids.length) return
    const updated = elements.map(e => ids.includes(e.id) ? { ...e, ...fields, style: { ...e.style, ...(fields.style || {}) } } : e)
    set({ elements: updated })
  },
  deleteSelected: () => {
    const { selectedIds, elements } = get()
    if (!selectedIds.length) return
    get().snapshot()
    set({ elements: elements.filter(e => !selectedIds.includes(e.id)), selectedIds: [] })
  },
  bringSelectedToFront: () => {
    const { selectedIds, elements } = get()
    if (!selectedIds.length) return
    get().snapshot()
    const rest = elements.filter(e => !selectedIds.includes(e.id))
    const chosen = elements.filter(e => selectedIds.includes(e.id))
    set({ elements: [...rest, ...chosen] })
  },
  sendSelectedToBack: () => {
    const { selectedIds, elements } = get()
    if (!selectedIds.length) return
    get().snapshot()
    const rest = elements.filter(e => !selectedIds.includes(e.id))
    const chosen = elements.filter(e => selectedIds.includes(e.id))
    set({ elements: [...chosen, ...rest] })
  },
  lockSelected: () => {
    const { selectedIds, elements } = get()
    if (!selectedIds.length) return
    get().snapshot()
    const updated = elements.map(e => selectedIds.includes(e.id) ? { ...e, locked: true } : e)
    set({ elements: updated })
  },
  unlockSelected: () => {
    const { selectedIds, elements } = get()
    if (!selectedIds.length) return
    get().snapshot()
    const updated = elements.map(e => selectedIds.includes(e.id) ? { ...e, locked: false } : e)
    set({ elements: updated })
  },
  groupSelected: () => {
    const { selectedIds, elements } = get()
    if (selectedIds.length < 2) return
    get().snapshot()
    const gid = nanoid(8)
    const updated = elements.map(e => selectedIds.includes(e.id) ? { ...e, groupId: gid } : e)
    set({ elements: updated })
  },
  ungroupSelected: () => {
    const { selectedIds, elements } = get()
    if (!selectedIds.length) return
    get().snapshot()
    const updated = elements.map(e => selectedIds.includes(e.id) ? { ...e, groupId: null } : e)
    set({ elements: updated })
  },
  startStroke: (point) => {
    const { tool, color, thickness } = get()
    const strokeType: DrawingEvent['type'] = tool === 'eraser' ? 'eraser' : 'pen'
    const id = nanoid(12)
    const newStroke: DrawingEvent = {
      id,
      type: strokeType,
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
    const index = strokes.findIndex((s) => s.id === event.id)
    if (index >= 0) {
      const updated = strokes.slice()
      updated[index] = event
      set({ strokes: updated })
    } else {
      set({ strokes: [...strokes, event] })
    }
  },
  startElement: (type, at, style) => {
    const id = nanoid(12)
    const { color, thickness } = get()
    const el: BoardElement = {
      id,
      type,
      x: at.x,
      y: at.y,
      width: 0,
      height: 0,
      rotation: 0,
      style: { stroke: color, strokeWidth: thickness, fill: null, ...style },
    }
    set({ currentElement: el, selectedIds: [id] })
  },
  updateElement: (to) => {
    const { currentElement } = get()
    if (!currentElement) return null
    const updated: BoardElement = { ...currentElement, ...to } as BoardElement
    set({ currentElement: updated })
    return updated
  },
  finishElement: () => {
    const { currentElement, elements } = get()
    if (!currentElement) return null
    const final = currentElement
    set({ elements: [...elements, final], currentElement: null })
    return final
  },
  setRemoteElement: (el) => {
    const { elements } = get()
    const idx = elements.findIndex(e => e.id === el.id)
    if (idx >= 0) {
      const copy = elements.slice()
      copy[idx] = el
      set({ elements: copy })
    } else {
      set({ elements: [...elements, el] })
    }
  },
}))
