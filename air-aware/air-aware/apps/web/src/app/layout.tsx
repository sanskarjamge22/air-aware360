import type { Metadata } from 'next';
import './globals.css';
import { AirAwareProvider } from '@/context/AirAwareContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { AiraGuide } from '@/components/AiraGuide';

export const metadata: Metadata = {
  title: 'AIR AWARE — 3D Real-Time Air Quality, Health & City Intelligence',
  description:
    'See the Air. Understand the Risk. Protect Your Health. Interactive 3D environmental intelligence platform for Maharashtra and Indian cities.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#050912] font-sans text-slate-100 antialiased">
        <AirAwareProvider>
          <div className="flex min-h-screen flex-col grid-backdrop">
            <Navbar />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
            <AiraGuide />
          </div>
        </AirAwareProvider>
      </body>
    </html>
  );
}
