"use client"
import { SocketProvider } from '../lib/socket'

export default function Providers({ children }: { children: React.ReactNode }) {
  return <SocketProvider>{children}</SocketProvider>
}
