"use client"
import { useEffect, useRef, useState } from 'react'
import { useSocket } from '../lib/socket'

interface ChatMessage {
  id: string
  userId: string
  name?: string
  text: string
  timestamp: number
}

export default function Chat({ boardId }: { boardId: string }) {
  const { socket } = useSocket()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [text, setText] = useState('')
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!socket) return
    const onNew = (msg: ChatMessage) => setMessages((prev) => [...prev, msg])
    socket.on('chat:new', onNew)
    return () => { socket.off('chat:new', onNew) }
  }, [socket])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages.length])

  const send = () => {
    const trimmed = text.trim()
    if (!trimmed || !socket) return
    socket.emit('chat:send', { boardId, text: trimmed })
    setText('')
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      send()
    }
  }

  return (
    <div className="fixed right-4 bottom-4 w-80 h-72 bg-white/90 backdrop-blur border rounded-xl shadow-lg flex flex-col">
      <div className="px-3 py-2 border-b font-medium">Chat</div>
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
        {messages.map((m) => (
          <div key={m.id} className="text-sm">
            <span className="text-gray-500 mr-2">{m.name || m.userId.slice(0,4)}</span>
            <span>{m.text}</span>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <div className="p-2 border-t flex gap-2">
        <input
          className="flex-1 border rounded-md px-2 py-1 text-sm"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type a message..."
        />
        <button className="px-3 py-1 rounded-md bg-primary text-white text-sm" onClick={send}>Send</button>
      </div>
    </div>
  )
}
