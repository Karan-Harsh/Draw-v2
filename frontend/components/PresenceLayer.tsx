"use client"
import { useEffect, useRef, useState } from 'react'
import { useSocket } from '../lib/socket'

export default function PresenceLayer({ boardId }: { boardId: string }) {
  const { socket } = useSocket()
  const [cursors, setCursors] = useState<Record<string, { x: number; y: number; name?: string }>>({})
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    if (!socket) return

    const onCursor = ({ userId, x, y, name }: any) => {
      setCursors((prev) => ({ ...prev, [userId]: { x, y, name } }))
    }

    socket.on('cursor-update', onCursor)
    return () => {
      socket.off('cursor-update', onCursor)
    }
  }, [socket])

  useEffect(() => {
    let raf = 0
    let last: { x: number; y: number } | null = null
    const tick = () => {
      if (socket && last) socket.emit('cursor-move', { boardId, x: last.x, y: last.y })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const handler = (e: MouseEvent) => { last = { x: e.clientX, y: e.clientY } }
    window.addEventListener('mousemove', handler)
    return () => { window.removeEventListener('mousemove', handler); cancelAnimationFrame(raf) }
  }, [socket, boardId])

  return (
    <>
      {Object.entries(cursors).map(([id, p]) => (
        <div key={id} className="pointer-events-none fixed z-50" style={{ left: p.x + 8, top: p.y + 8 }}>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-accent" />
            <span className="text-xs bg-white/80 px-1.5 py-0.5 rounded-md border">{p.name || id.slice(0, 4)}</span>
          </div>
        </div>
      ))}
    </>
  )
}
