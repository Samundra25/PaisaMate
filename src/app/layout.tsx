import '@/app/globals.css'
import { cn } from '@/lib/utils/cn'
import { AuthProvider } from '@/lib/hooks/useAuth'
import { Inter } from 'next/font/google'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'PaisaMate',
  description: 'Your money, your control.'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={cn('min-h-screen bg-background font-sans', inter.className)}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
