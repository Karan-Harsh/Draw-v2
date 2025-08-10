"use client"
import { useCallback } from 'react'

export default function ExportButton() {
  const onExport = useCallback(() => {
    const node = document.querySelector('canvas') as HTMLCanvasElement | null
    if (!node) return
    const url = node.toDataURL('image/png')
    const link = document.createElement('a')
    link.href = url
    link.download = `board-${Date.now()}.png`
    link.click()
  }, [])

  return (
    <button onClick={onExport} className="rounded-md border px-3 py-1.5">Export PNG</button>
  )
}
