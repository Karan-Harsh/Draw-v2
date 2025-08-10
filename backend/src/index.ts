import 'dotenv/config'
import express from 'express'
import http from 'http'
import cors from 'cors'
import { Server } from 'socket.io'
import { createAdapter } from '@socket.io/redis-adapter'
import { createClient } from 'redis'
import { json } from 'body-parser'
import { router as boardRouter } from './routes/boards'
import { limiter } from './middleware/rateLimit'

const app = express()
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || '*', credentials: true }))
app.use(limiter)
app.use(json())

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
    socket.on('join-board', ({ boardId }) => {
      socket.join(boardId)
      socket.to(boardId).emit('user-joined', { socketId: socket.id })
    })

    socket.on('leave-board', ({ boardId }) => {
      socket.leave(boardId)
      socket.to(boardId).emit('user-left', { socketId: socket.id })
    })

    socket.on('draw-start', ({ boardId, event }) => {
      socket.to(boardId).emit('drawing-update', event)
    })
    socket.on('draw-continue', ({ boardId, event }) => {
      socket.to(boardId).emit('drawing-update', event)
    })
    socket.on('draw-end', ({ boardId, event }) => {
      socket.to(boardId).emit('drawing-update', event)
    })

    socket.on('cursor-move', ({ boardId, x, y, userId }) => {
      socket.to(boardId).emit('cursor-update', { userId: userId || socket.id, x, y })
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
