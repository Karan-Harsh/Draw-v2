"use client"
import Link from 'next/link'
import ExportButton from './ExportButton'
import ThemeToggle from './ThemeToggle'
import { useParams } from 'next/navigation'

export default function BoardHeader() {
  const params = useParams<{ id: string }>()
  return (
    <div className="fixed top-0 inset-x-0 z-40 h-12 px-4 border-b bg-white/80 backdrop-blur flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Link href="/" className="font-medium">Drawboard</Link>
        <span className="text-gray-400">/</span>
        <span className="text-gray-700">Board {String(params?.id)}</span>
      </div>
      <div className="flex items-center gap-2">
        <button className="rounded-md border px-3 py-1.5">Share</button>
        <ExportButton />
        <ThemeToggle />
      </div>
    </div>
  )
}
