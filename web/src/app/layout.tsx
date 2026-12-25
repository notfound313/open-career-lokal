import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Career-Ops Lokal',
  description: 'Alat pencarian kerja lokal yang berjalan di komputer sendiri',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="bg-bg text-fg min-h-screen">
        {children}
      </body>
    </html>
  );
}
