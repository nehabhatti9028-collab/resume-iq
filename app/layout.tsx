
import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'ResumeIQ — Career Intelligence',
    template: '%s | ResumeIQ',
  },
  description:
    'Discover your career potential. Build intelligent resumes, match opportunities and grow your professional identity.',
  applicationName: 'ResumeIQ',
  keywords: [
    'AI Resume Builder',
    'Resume Analyzer',
    'ATS Resume Checker',
    'Career Intelligence',
    'Job Matching',
  ],
  icons: {
    icon: '/icon.svg',
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#090c11',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
