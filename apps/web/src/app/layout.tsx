import type { Metadata } from 'next'
import { Inter } from 'next/font/google'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'ChatKit — Live Chat for Indie SaaS',
  description: 'A Crisp alternative for indie SaaS. Live chat widget with real-time messaging.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className} style={{ margin: 0, backgroundColor: '#0f0f14', color: '#fff' }}>
        {children}
      </body>
    </html>
  )
}
