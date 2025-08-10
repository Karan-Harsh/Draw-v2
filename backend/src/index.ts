import 'dotenv/config'
import express from 'express'
import http from 'http'
import cors from 'cors'
import { Server } from 'socket.io'
import { createAdapter } from '@socket.io/redis-adapter'
import { createClient } from 'redis'
import bodyParser from 'body-parser'
import { router as boardRouter } from './routes/boards'
import { limiter } from './middleware/rateLimit'

const app = express()
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || '*', credentials: true }))
app.use(limiter)
app.use(bodyParser.json())

app.use('/health', (_req, res) => res.json({ ok: true }))
app.use('/api/boards', boardRouter)

const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: process.env.CORS_ORIGIN?.split(',') || '*', credentials: true },
  transports: ['websocket']
})

const redisUrl = process.env.REDIS_URL

async function bootstrap() {
  if (redisUrl) {
    const pubClient = createClient({ url: redisUrl })
    const subClient = pubClient.duplicate()
    await pubClient.connect()
    await subClient.connect()
    io.adapter(createAdapter(pubClient, subClient))
  }

  io.on('connection', (socket) => {
    socket.on('join-board', ({ boardId, name }) => {
      socket.data.name = typeof name === 'string' ? name : undefined
      socket.join(boardId)
      socket.to(boardId).emit('user-joined', { socketId: socket.id, name: socket.data.name })
    })

    socket.on('leave-board', ({ boardId }) => {
      socket.leave(boardId)
      socket.to(boardId).emit('user-left', { socketId: socket.id })
    })

    socket.on('draw-start', ({ boardId, event }) => {
      socket.to(boardId).emit('draw-start', event)
    })
    socket.on('draw-continue', ({ boardId, event }) => {
      socket.to(boardId).emit('draw-continue', event)
    })
    socket.on('draw-end', ({ boardId, event }) => {
      socket.to(boardId).emit('draw-end', event)
    })

    // Elements (rect/ellipse) live updates
    socket.on('element:update', ({ boardId, element }) => {
      socket.to(boardId).emit('element:update', element)
    })
    socket.on('element:delete', ({ boardId, id }) => {
      socket.to(boardId).emit('element:delete', { id })
    })
    socket.on('element:reorder', ({ boardId, order }) => {
      socket.to(boardId).emit('element:reorder', { order })
    })

    socket.on('cursor-move', ({ boardId, x, y, userId }) => {
      socket.to(boardId).emit('cursor-update', { userId: userId || socket.id, name: socket.data.name, x, y })
    })

    // Ephemeral chat messages in a board room
    socket.on('chat:send', ({ boardId, text, userId }) => {
      const message = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
        userId: userId || socket.id,
        name: socket.data.name,
        text: String(text || ''),
        timestamp: Date.now(),
      }
      io.to(boardId).emit('chat:new', message)
    })

    // Collaborative notes
    socket.on('note:create', (note) => {
      const rooms = Array.from(socket.rooms).filter(r => r !== socket.id)
      for (const room of rooms) io.to(room).emit('note:create', note)
    })
    socket.on('note:update', (note) => {
      const rooms = Array.from(socket.rooms).filter(r => r !== socket.id)
      for (const room of rooms) io.to(room).emit('note:update', note)
    })

    socket.on('disconnecting', () => {
      for (const room of socket.rooms) {
        if (room !== socket.id) socket.to(room).emit('user-left', { socketId: socket.id })
      }
    })
  })

  const port = Number(process.env.SOCKET_PORT || 3001)
  server.listen(port, () => {
    console.log(`Server listening on ${port}`)
  })
}

bootstrap().catch((err) => {
  console.error(err)
  process.exit(1)
})
