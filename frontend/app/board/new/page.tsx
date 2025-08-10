import { redirect } from 'next/navigation'
import { nanoid } from 'nanoid'

export default function NewBoardPage() {
  const id = nanoid(12)
  redirect(`/board/${id}`)
}
