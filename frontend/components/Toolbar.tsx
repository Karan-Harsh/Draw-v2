"use client"
import { useBoardStore } from '../store/boardStore'
import { useState } from 'react'

export default function Toolbar() {
  const { tool, color, thickness } = useBoardStore(s => ({ tool: s.tool, color: s.color, thickness: s.thickness }))
  const setTool = (t: any) => useBoardStore.setState({ tool: t })
  const setColor = (c: string) => useBoardStore.setState({ color: c })
  const setThickness = (n: number) => useBoardStore.setState({ thickness: n })
  const [localColor, setLocalColor] = useState(color)
  const { deleteSelected, bringSelectedToFront, sendSelectedToBack, lockSelected, unlockSelected, groupSelected, ungroupSelected, undo, redo } = useBoardStore.getState()

  return (
    <div className="fixed left-4 top-1/2 -translate-y-1/2 rounded-xl bg-white/80 backdrop-blur p-3 shadow-lg border flex flex-col gap-3">
      <button className={`px-3 py-2 rounded-md border ${tool==='select'?'bg-primary text-white':'bg-white'}`} onClick={() => setTool('select')}>Select</button>
      <button className={`px-3 py-2 rounded-md border ${tool==='pen'?'bg-primary text-white':'bg-white'}`} onClick={() => setTool('pen')}>Pen</button>
      <button className={`px-3 py-2 rounded-md border ${tool==='eraser'?'bg-primary text-white':'bg-white'}`} onClick={() => setTool('eraser')}>Eraser</button>
      <button className={`px-3 py-2 rounded-md border ${tool==='rect'?'bg-primary text-white':'bg-white'}`} onClick={() => setTool('rect')}>Rect</button>
      <button className={`px-3 py-2 rounded-md border ${tool==='ellipse'?'bg-primary text-white':'bg-white'}`} onClick={() => setTool('ellipse')}>Ellipse</button>
      <button className={`px-3 py-2 rounded-md border ${tool==='line'?'bg-primary text-white':'bg-white'}`} onClick={() => setTool('line')}>Line</button>
      <button className={`px-3 py-2 rounded-md border ${tool==='arrow'?'bg-primary text-white':'bg-white'}`} onClick={() => setTool('arrow')}>Arrow</button>
      <button className={`px-3 py-2 rounded-md border ${tool==='text'?'bg-primary text-white':'bg-white'}`} onClick={() => setTool('text')}>Text</button>
      <div className="h-px bg-gray-200" />
      <div className="flex gap-2">
        <button className="px-3 py-2 rounded-md border bg-white" onClick={() => {
          const { selectedIds, elements } = useBoardStore.getState() as any
          if (!selectedIds?.length) return
          const order = elements.map((e: any) => e.id).filter((id: string) => !selectedIds.includes(id))
          const newOrder = [...selectedIds, ...order]
          window.dispatchEvent(new CustomEvent('emit-element-reorder', { detail: { order: newOrder } }))
          sendSelectedToBack()
        }}>Send Back</button>
        <button className="px-3 py-2 rounded-md border bg-white" onClick={() => {
          const { selectedIds, elements } = useBoardStore.getState() as any
          if (!selectedIds?.length) return
          const rest = elements.map((e: any) => e.id).filter((id: string) => !selectedIds.includes(id))
          const newOrder = [...rest, ...selectedIds]
          window.dispatchEvent(new CustomEvent('emit-element-reorder', { detail: { order: newOrder } }))
          bringSelectedToFront()
        }}>Bring Front</button>
        <button className="px-3 py-2 rounded-md border bg-white" onClick={() => {
          const { selectedIds } = useBoardStore.getState() as any
          if (!selectedIds?.length) return
          for (const id of selectedIds) {
            window.dispatchEvent(new CustomEvent('emit-element-delete', { detail: { id } }))
          }
          deleteSelected()
        }}>Delete</button>
      </div>
      <button className="px-3 py-2 rounded-md border bg-white" onClick={async () => {
        // Add sample sticky note via dynamic import
        try {
          const mod = await import('../store/notesStore')
          const store = mod.useNotesStore
          store.getState().addNote('yellow')
          const note = store.getState().notes.at(-1)
          const { socket } = (await import('../lib/socket')) as any
          // socket is context-based; emit via window-scoped helper below
          if (note && typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('emit-note-create', { detail: note }))
          }
        } catch {}
      }}>Add Note</button>
      <div className="flex items-center gap-2">
        <input type="color" value={localColor} onChange={(e)=>{ setLocalColor(e.target.value); setColor(e.target.value) }} />
        <input type="range" min={1} max={20} value={thickness} onChange={(e)=> setThickness(Number(e.target.value))} />
      </div>
      <div className="flex gap-2">
        <button className="px-3 py-2 rounded-md border bg-white" onClick={() => undo()}>Undo</button>
        <button className="px-3 py-2 rounded-md border bg-white" onClick={() => redo()}>Redo</button>
      </div>
      <div className="flex gap-2">
        <button className="px-3 py-2 rounded-md border bg-white" onClick={() => groupSelected()}>Group</button>
        <button className="px-3 py-2 rounded-md border bg-white" onClick={() => ungroupSelected()}>Ungroup</button>
      </div>
      <div className="flex gap-2">
        <button className="px-3 py-2 rounded-md border bg-white" onClick={() => lockSelected()}>Lock</button>
        <button className="px-3 py-2 rounded-md border bg-white" onClick={() => unlockSelected()}>Unlock</button>
      </div>
    </div>
  )
}
