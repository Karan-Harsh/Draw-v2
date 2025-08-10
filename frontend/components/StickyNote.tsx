"use client"
import { Rnd } from 'react-rnd'
import { useEffect, useState } from 'react'
import { useSocket } from '../lib/socket'

export interface StickyNoteData {
  id: string
  x: number
  y: number
  width: number
  height: number
  color: 'yellow' | 'blue' | 'green' | 'pink'
  text: string
}

const colorMap: Record<StickyNoteData['color'], string> = {
  yellow: '#FEF08A',
  blue: '#BFDBFE',
  green: '#BBF7D0',
  pink: '#FBCFE8',
}

export default function StickyNote({ note, onChange }: { note: StickyNoteData; onChange: (n: StickyNoteData) => void }) {
  const { socket } = useSocket()
  const [value, setValue] = useState(note.text)
  useEffect(() => setValue(note.text), [note.text])

  return (
    <Rnd
      size={{ width: note.width, height: note.height }}
      position={{ x: note.x, y: note.y }}
      onDragStop={(_e, d) => {
        const updated = { ...note, x: d.x, y: d.y }
        onChange(updated)
        socket?.emit('note:update', updated)
      }}
      onResizeStop={(_e, _dir, ref, _delta, position) => {
        const updated = { ...note, width: ref.offsetWidth, height: ref.offsetHeight, ...position }
        onChange(updated)
        socket?.emit('note:update', updated)
      }}
      bounds="parent"
    >
      <div className="rounded-lg p-2" style={{ background: colorMap[note.color] }}>
        <textarea
          className="w-full h-full bg-transparent outline-none resize-none"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={() => { const updated = { ...note, text: value }; onChange(updated); socket?.emit('note:update', updated) }}
        />
      </div>
    </Rnd>
  )
}
