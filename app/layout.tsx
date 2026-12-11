import type { Metadata } from 'next';
import './styles/main.scss';

export const metadata: Metadata = {
  title: 'Frontend Mentor | Pomodoro app',
  description: 'A Pomodoro timer with short and long breaks, custom durations, colours and fonts.',
  icons: { icon: '/assets/favicon-32x32.png' },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
