import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GM-CUTZ — Online Terminbuchung",
  description:
    "Buche deinen persönlichen 1-on-1 Termin bei GM-CUTZ. Service, Wunschdatum und freien Zeitslot wählen — sofortige E-Mail-Bestätigung inkl. .ics Kalenderdatei.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="de"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-matte text-white">
        {children}
      </body>
    </html>
  );
}
