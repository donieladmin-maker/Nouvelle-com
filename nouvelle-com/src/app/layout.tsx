import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nouvelle Com — Billetterie & Événements",
  description: "Découvrez nos événements et réservez vos places VIP, Premium et Standard.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-[#15181B] text-white antialiased">
        {children}
      </body>
    </html>
  );
}
