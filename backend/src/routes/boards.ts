import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { nanoid } from 'nanoid'

export const router = Router()
const prisma = new PrismaClient()

router.post('/', async (req, res) => {
  const { name, creatorId, isPublic } = req.body || {}
  const id = nanoid(12)
  const board = await prisma.board.create({ data: { id, name: name || 'Untitled Board', creatorId, isPublic: isPublic ?? true } })
  res.json(board)
})

router.get('/:id', async (req, res) => {
  const board = await prisma.board.findUnique({ where: { id: req.params.id } })
  if (!board) return res.status(404).json({ error: 'Not found' })
  res.json(board)
})

router.put('/:id', async (req, res) => {
  const { name, isPublic, canvasData } = req.body || {}
  const board = await prisma.board.update({ where: { id: req.params.id }, data: { name, isPublic, canvasData } })
  res.json(board)
})
