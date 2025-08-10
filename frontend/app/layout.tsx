import type { Metadata } from 'next'
import './globals.css'
import Providers from './providers'
import NameGate from './name-gate'

export const metadata: Metadata = {
  title: 'Drawboard',
  description: 'Real-time collaborative whiteboard',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <Providers>
          <NameGate />
          {children}
        </Providers>
      </body>
    </html>
  )
}
