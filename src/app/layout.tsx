import type { Metadata } from "next";
import "./globals.css";
import { LanguageProvider } from "@/components/LanguageContext";

export const metadata: Metadata = {
  title: "KUZAN STORE — E-Commerce & Réseau de Partenaires Tunisie",
  description:
    "Plateforme tunisienne de commerce électronique avec paiement à la livraison (COD) et réseau de partenaires sans stock.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" dir="ltr">
      <body className="antialiased">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
