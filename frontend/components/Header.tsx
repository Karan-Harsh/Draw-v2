import Link from 'next/link'

export default function Header() {
  return (
    <header className="fixed top-0 inset-x-0 h-14 bg-white/80 backdrop-blur border-b flex items-center px-4 justify-between">
      <Link href="/" className="font-medium">Drawboard</Link>
      <div className="flex items-center gap-3">
        <button className="rounded-md border px-3 py-1.5">Share</button>
        <div className="w-7 h-7 rounded-full bg-gray-300" />
      </div>
    </header>
  )
}
