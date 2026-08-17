import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sirr — Piscines privées à Tanger',
  description: "Réservez une piscine privée à l'heure ou à la journée à Tanger."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="bg-sand text-ink">{children}</body>
    </html>
  );
}
