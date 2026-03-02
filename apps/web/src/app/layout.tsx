import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Providers from './providers'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  metadataBase: new URL('https://chatkit.threestack.io'),
  title: {
    default: 'ChatKit — Live Chat for Indie SaaS',
    template: '%s | ChatKit',
  },
  description:
    'A Crisp alternative for indie SaaS. Drop a 2-line script tag, get real-time chat in minutes. Only $9/mo.',
  keywords: ['live chat', 'indie saas', 'customer support', 'chat widget', 'crisp alternative'],
  authors: [{ name: 'ThreeStack' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://chatkit.threestack.io',
    siteName: 'ChatKit',
    title: 'ChatKit — Live Chat for Indie SaaS',
    description:
      'A Crisp alternative for indie SaaS. Drop a 2-line script tag, get real-time chat in minutes. Only $9/mo.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ChatKit' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ChatKit — Live Chat for Indie SaaS',
    description:
      'A Crisp alternative for indie SaaS. Drop a 2-line script tag, get real-time chat in minutes. Only $9/mo.',
    images: ['/og-image.png'],
    creator: '@threestack',
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
