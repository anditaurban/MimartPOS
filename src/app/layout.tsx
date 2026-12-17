import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { PosProvider } from "@/context/PosContext";
import { PersistentShell } from "@/components/layout/PersistentShell";
import { ToastContainer } from "@/components/ui/ToastContainer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "POS Minimarket — Sistem Kasir & Operasional Toko",
  description: "Prototipe frontend POS & Manajemen Minimarket (Simulasi Lokal)",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        <PosProvider>
          <PersistentShell>{children}</PersistentShell>
          <ToastContainer />
        </PosProvider>
      </body>
    </html>
  );
}
