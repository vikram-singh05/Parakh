import type { Metadata, Viewport } from "next";
import { Archivo, Newsreader } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { env } from "@/env";
import "@/styles/globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
  style: ["normal", "italic"],
});

const description =
  "Parakh compares photographs of Indian handicrafts with verified reference pieces. It reports what the photographs support and what they cannot.";

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
  applicationName: "Parakh",
  manifest: "/manifest.webmanifest",
  title: {
    default: "Parakh — inspection notes for Indian handicrafts",
    template: "%s | Parakh",
  },
  description,
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Parakh",
    title: "Parakh — inspection notes for Indian handicrafts",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "Parakh — inspection notes for Indian handicrafts",
    description,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-180.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "Parakh",
    statusBarStyle: "default",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#16202e",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const messages = await getMessages();

  return (
    <html lang="en" className={`${archivo.variable} ${newsreader.variable}`}>
      <body className="min-h-screen bg-paper text-ink antialiased">
        <NextIntlClientProvider locale="en" messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
