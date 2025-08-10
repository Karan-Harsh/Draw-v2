import { createClient } from 'redis'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()
const redis = process.env.REDIS_URL ? createClient({ url: process.env.REDIS_URL }) : undefined

export async function saveBoardSnapshot(boardId: string, canvasData: any) {
  if (redis && !redis.isOpen) await redis.connect()
  if (redis) {
    await redis.set(`board:${boardId}:snapshot`, JSON.stringify(canvasData), { EX: 3600 })
  }
  await prisma.board.update({ where: { id: boardId }, data: { canvasData } })
}

export async function getBoardSnapshot(boardId: string) {
  if (redis && !redis.isOpen) await redis.connect()
  if (redis) {
    const cached = await redis.get(`board:${boardId}:snapshot`)
    if (cached) return JSON.parse(cached)
  }
  const board = await prisma.board.findUnique({ where: { id: boardId } })
  return board?.canvasData
}
