import type { Metadata } from 'next'
import { Urbanist } from 'next/font/google'
import './globals.css'

const urbanist = Urbanist({ subsets: ['latin'], variable: '--font-urbanist', display: 'swap' })

export const metadata: Metadata = {
  title: 'ECOM · Digital Amenities | Espacio de trabajo',
  description: 'Espacio de trabajo compartido entre ECOM y Digital Amenities: quién debe qué, para cuándo y qué falta para avanzar.',
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={urbanist.variable}>
      <body className="min-h-screen">{children}</body>
    </html>
  )
}
