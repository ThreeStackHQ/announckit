import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { SessionProvider } from 'next-auth/react';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'AnnouncKit — Announcement bars for indie SaaS',
  description:
    'Add announcement bars, toasts, and modals to your SaaS in 5 minutes. Hello Bar but $9/mo.',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? 'https://announckit.threestack.io'
  ),
  openGraph: {
    title: 'AnnouncKit — Announcement bars for indie SaaS',
    description:
      'Add announcement bars, toasts, and modals to your SaaS in 5 minutes. Hello Bar but $9/mo.',
    url: 'https://announckit.threestack.io',
    siteName: 'AnnouncKit',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AnnouncKit',
    description: 'Announcement bars for indie SaaS — Hello Bar, but $9/mo',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
