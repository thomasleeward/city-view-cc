import {SiteBrandProvider} from '@/lib/proofadmin/site-chrome-logos';
import {sharingMetadata,publishedBrand} from '@/lib/proofadmin/sharing-server';
import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-display",
  subsets: ["latin"],
});

const defaultMetadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://cityviewcc.com",
  ),
  title: {
    default: "City View Community Church",
    template: "%s | City View Community Church",
  },
  description:
    "City View Community Church in Santee, CA. Sundays at 8:30AM and 10:30AM.",
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
  openGraph: {
    title: "City View Community Church",
    description:
      "A warm, welcoming church helping people discover their purpose and live on mission.",
    url: "/",
    siteName: "City View Community Church",
    locale: "en_US",
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body><SiteBrandProvider {...await publishedBrand()}>{children}</SiteBrandProvider></body>
    </html>
  );
}

export async function generateMetadata(){return sharingMetadata(undefined,defaultMetadata);}
