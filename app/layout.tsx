import type { Metadata } from 'next';
import { JetBrains_Mono } from 'next/font/google';
import './globals.css';

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Specter OSINT - Self-Hosted Intelligence Dossier & Entity Graph',
  description:
    'Minimalist self-hosted OSINT investigation dashboard. Zero server image storage: loads target photos client-side from external URLs. Features interactive entity graph connection links, handle slots, target dossiers, and intelligence reports.',
  openGraph: {
    title: 'Specter OSINT - Self-Hosted Intelligence Dossier & Entity Graph',
    description:
      'Minimalist self-hosted OSINT investigation dashboard. Zero server image storage: loads target photos client-side from external URLs.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Specter OSINT - Self-Hosted Intelligence Dossier & Entity Graph',
    description:
      'Minimalist self-hosted OSINT investigation dashboard with interactive entity link graph and handle slots.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jetbrainsMono.variable}>
      <body
        className="antialiased text-slate-50 selection:bg-cyan-500/30 selection:text-cyan-50"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
