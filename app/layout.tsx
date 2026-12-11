import type { Metadata } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const source = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-source",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Auditor de Avisos de Privacidad · LFPDPPP 2025",
  description:
    "Revisión de avisos de privacidad conforme a la LFPDPPP 2025. Herramienta de apoyo para abogados. Legal AI Hackathon by Lawgic.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-MX">
      <body className={`${source.variable} ${fraunces.variable} antialiased`}>{children}</body>
    </html>
  );
}
