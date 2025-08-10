import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-3xl font-semibold">Drawboard</h1>
      <Link className="rounded-md bg-primary px-4 py-2 text-primary-foreground" href="/board/new">Create Board</Link>
    </main>
  )
}
