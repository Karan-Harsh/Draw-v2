"use client"
import { Rnd } from 'react-rnd'
import { useEffect, useState } from 'react'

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
  const [value, setValue] = useState(note.text)
  useEffect(() => setValue(note.text), [note.text])

  return (
    <Rnd
      size={{ width: note.width, height: note.height }}
      position={{ x: note.x, y: note.y }}
      onDragStop={(_e, d) => onChange({ ...note, x: d.x, y: d.y })}
      onResizeStop={(_e, _dir, ref, _delta, position) => onChange({ ...note, width: ref.offsetWidth, height: ref.offsetHeight, ...position })}
      bounds="parent"
    >
      <div className="rounded-lg p-2" style={{ background: colorMap[note.color] }}>
        <textarea
          className="w-full h-full bg-transparent outline-none resize-none"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={() => onChange({ ...note, text: value })}
        />
      </div>
    </Rnd>
  )
}
