import type { Metadata } from 'next';
import './globals.css';
import Faveicon from '@/icons/Faveicon.svg';
import { Inter, Space_Grotesk } from 'next/font/google';
import { cn } from '@/lib/utils';
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider } from '@/hooks/auth-provider';
import { enableMapSet } from 'immer';
// `WsInitializer` removed — static filters are fetched elsewhere now.

// Enable Immer MapSet plugin for Zustand store
enableMapSet();

const fontInter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

const fontSpaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
});

export const metadata: Metadata = {
  title: 'LeadGen',
  description: 'A cutting-edge school management application with a futuristic GUI and real-time fingerprint attendance tracking',
  icons: {
    icon: [
      { url: (Faveicon as any).src ?? (Faveicon as any), sizes: 'any', type: 'image/svg+xml' },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={cn('font-body antialiased', fontInter.variable, fontSpaceGrotesk.variable)} suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => { try { document.documentElement.classList.add('dark'); } catch (e) {} })();`,
          }}
        />
          <AuthProvider>
            <div className="fixed inset-0 -z-10 h-full w-full bg-gradient-to-br from-blue-200 via-sky-100 to-slate-50 dark:from-slate-800 dark:via-slate-900 dark:to-blue-950">
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_hsl(var(--primary)/0.18),_transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top_left,_hsl(var(--primary)/0.18),_transparent_55%)]" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_rgba(56,189,248,0.12),_transparent_45%)] dark:bg-[radial-gradient(ellipse_at_bottom_right,_rgba(56,189,248,0.06),_transparent_45%)]" />
            </div>
            {children}
            <Toaster />
            <footer className="fixed bottom-1 right-0 text-base text-muted-foreground/50">
              Powered By R.V.C Robotics Club
            </footer>
          </AuthProvider>
      </body>
    </html>
  );
}
