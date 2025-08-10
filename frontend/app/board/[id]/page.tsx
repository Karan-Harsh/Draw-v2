'use client'
import { useEffect } from 'react'
import { useParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import { useSocket } from '../../../lib/socket'
import Toolbar from '../../../components/Toolbar'
import BoardHeader from '../../../components/BoardHeader'
import PresenceLayer from '../../../components/PresenceLayer'
import CommandPalette from '../../../components/CommandPalette'
import UsersPanel from '../../../components/UsersPanel'
import NotesLayer from '../../../components/NotesLayer'
import Chat from '../../../components/Chat'

const Canvas = dynamic(() => import('../../../components/Canvas'), { ssr: false })

export default function BoardPage() {
  const params = useParams<{ id: string }>()
  const { socket, connected } = useSocket()
  const name = typeof window !== 'undefined' ? (localStorage.getItem('displayName') || '') : ''

  useEffect(() => {
    if (!socket || !params?.id) return
    socket.emit('join-board', { boardId: params.id, name: name || undefined })
    return () => {
      socket.emit('leave-board', { boardId: params.id })
    }
  }, [socket, params?.id, name])

  return (
    <div className="h-screen w-screen">
      <BoardHeader />
      <Canvas boardId={String(params?.id)} connected={connected} />
      <NotesLayer />
      <Toolbar />
      <PresenceLayer boardId={String(params?.id)} />
      <CommandPalette />
      <UsersPanel />
      <Chat boardId={String(params?.id)} />
    </div>
  )
}
