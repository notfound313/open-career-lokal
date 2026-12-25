import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Open Career',
  description: 'Alat pencarian kerja lokal yang berjalan di komputer sendiri',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-bg text-text font-body antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
