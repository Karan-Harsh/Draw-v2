"use client"
import { useEffect, useState } from 'react'
import { useSocket } from '../lib/socket'

export default function UsersPanel() {
  const { socket } = useSocket()
  const [users, setUsers] = useState<Array<{ id: string; name?: string }>>([])

  useEffect(() => {
    if (!socket) return
    const onJoin = ({ socketId, name }: any) => setUsers((u) => {
      const exists = u.some(x => x.id === socketId)
      if (exists) return u
      return [...u, { id: socketId, name }]
    })
    const onLeave = ({ socketId }: any) => setUsers((u) => u.filter((x) => x.id !== socketId))
    socket.on('user-joined', onJoin)
    socket.on('user-left', onLeave)
    return () => {
      socket.off('user-joined', onJoin)
      socket.off('user-left', onLeave)
    }
  }, [socket])

  return (
    <aside className="fixed right-4 top-20 w-56 rounded-xl bg-white/80 backdrop-blur p-3 shadow-lg border">
      <h3 className="text-sm text-gray-600 mb-2">Active Users</h3>
      <ul className="grid gap-2">
        {users.map(({ id, name }) => (
          <li key={id} className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500" />
            <span className="truncate text-sm">{name || id}</span>
          </li>
        ))}
        {users.length === 0 && <li className="text-xs text-gray-500">No other users</li>}
      </ul>
    </aside>
  )
}
