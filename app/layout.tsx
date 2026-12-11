import type { Metadata } from 'next';
import { Kumbh_Sans, Roboto_Slab, Space_Mono } from 'next/font/google';
import { themeScript } from '@/lib/theme';
import './styles/main.scss';

// Self-hosted at build time by next/font: no request to Google at runtime.
const kumbhSans = Kumbh_Sans({
  weight: ['700'],
  subsets: ['latin'],
  variable: '--font-kumbh-sans',
});
const robotoSlab = Roboto_Slab({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-roboto-slab',
});
const spaceMono = Space_Mono({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-space-mono',
});

export const metadata: Metadata = {
  title: 'Frontend Mentor | Pomodoro app',
  description: 'A Pomodoro timer with short and long breaks, custom durations, colours and fonts.',
  icons: { icon: '/assets/favicon-32x32.png' },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  const fonts = `${kumbhSans.variable} ${robotoSlab.variable} ${spaceMono.variable}`;
  return (
    // The theme script sets data-color / data-font before React loads
    <html lang="en" className={fonts} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
