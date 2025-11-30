import React from 'react'
import './globals.css'

export const metadata = {
  title: 'Xeno - Shopify Analytics Platform',
  description: 'Enterprise-grade Shopify data insights and analytics platform',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <div id="root">
          {children}
        </div>
      </body>
    </html>
  )
}