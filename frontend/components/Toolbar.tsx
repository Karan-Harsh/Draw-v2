"use client"
import { useBoardStore } from '../store/boardStore'
import { useState } from 'react'

export default function Toolbar() {
  const { tool, color, thickness } = useBoardStore(s => ({ tool: s.tool, color: s.color, thickness: s.thickness }))
  const setTool = (t: 'pen' | 'eraser') => useBoardStore.setState({ tool: t })
  const setColor = (c: string) => useBoardStore.setState({ color: c })
  const setThickness = (n: number) => useBoardStore.setState({ thickness: n })
  const [localColor, setLocalColor] = useState(color)

  return (
    <div className="fixed left-4 top-1/2 -translate-y-1/2 rounded-xl bg-white/80 backdrop-blur p-3 shadow-lg border flex flex-col gap-3">
      <button className={`px-3 py-2 rounded-md border ${tool==='pen'?'bg-primary text-white':'bg-white'}`} onClick={() => setTool('pen')}>Pen</button>
      <button className={`px-3 py-2 rounded-md border ${tool==='eraser'?'bg-primary text-white':'bg-white'}`} onClick={() => setTool('eraser')}>Eraser</button>
      <div className="flex items-center gap-2">
        <input type="color" value={localColor} onChange={(e)=>{ setLocalColor(e.target.value); setColor(e.target.value) }} />
        <input type="range" min={1} max={20} value={thickness} onChange={(e)=> setThickness(Number(e.target.value))} />
      </div>
    </div>
  )
}
