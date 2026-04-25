import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import { AuthProvider } from "@/components/auth-provider"
import ScrollToTop from "@/components/ScrollToTop"
import Script from "next/script"
import "./globals.css"

const _inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "GSTGenius - Best GST Invoicing & Billing Software for Indian Businesses | Free Invoice Generator",
  description: "Complete GST invoicing software for India. Generate GST invoices, e-way bills, GSTR-1/3B reports, manage inventory, TDS, and collaborate with CAs. Free forever plan. Try the best online invoice generator for small businesses, startups & accountants.",
  keywords: [
    "GST software India",
    "GST invoice generator",
    "free invoice generator India",
    "GST billing software",
    "online invoicing software India",
    "e-way bill generator",
    "GSTR-1 software",
    "GSTR-3B filing",
    "invoice maker online free",
    "TDS management software",
    "inventory management India",
    "CA software India",
    "accountant software",
    "GST calculator",
    "tax invoice generator",
    "billing software for small business India",
    "cloud accounting software",
    "WhatsApp invoice",
    "payment link generator",
    "recurring invoices",
    "quotation maker",
    "multi-currency invoicing",
    "team collaboration accounting",
    "chartered accountant tools",
    "GST compliance software"
  ],
  authors: [{ name: "GSTGenius" }],
  creator: "GSTGenius",
  publisher: "GSTGenius",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://gstgenius-6f0d0.web.app'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: "GSTGenius - India's Best Free GST Invoice & Billing Software",
    description: "Complete GST invoicing solution for businesses & CAs. Generate invoices, e-way bills, file GSTR returns, manage inventory & TDS. FREE forever plan with unlimited invoices.",
    url: 'https://gstgenius-6f0d0.web.app',
    siteName: 'GSTGenius',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: '/gst-genius-logo.png',
        width: 1200,
        height: 630,
        alt: 'GSTGenius - GST Invoicing Software',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: "GSTGenius - Best Free GST Invoice Generator for India",
    description: "Generate GST invoices, e-way bills, GSTR reports. FREE forever plan. Perfect for businesses & CAs.",
    images: ['/gst-genius-logo.png'],
    creator: '@GSTGenius',
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/gst-genius-logo.png',
    apple: '/gst-genius-logo.png',
  },
  manifest: '/manifest.json',
  verification: {
    google: 'your-google-verification-code',
  },
  category: 'finance',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`font-sans antialiased`}>
        <AuthProvider>
          <ScrollToTop />
          {children}
        </AuthProvider>
        <Script
          id="razorpay-checkout-js"
          src="https://checkout.razorpay.com/v1/checkout.js"
        />
      </body>
    </html>
  )
}
