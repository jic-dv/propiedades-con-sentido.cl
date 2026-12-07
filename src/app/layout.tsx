import { clientEnv } from "@/lib/env/client";
import "@/lib/env/server";
import type { Metadata, Viewport } from "next";
import {
  BASE_KEYWORDS,
  OG_IMAGE,
  seoTitle,
  SITE_AUTHOR,
  SITE_DESCRIPTION,
  SITE_NAME,
  socialMetadata,
} from "@/lib/seo";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import ToastProvider from "@/shared/components/ui/toaster";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  // Solo se usa en el panel: sin precarga, para no competir con la imagen de la portada.
  preload: false,
});

const display = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  // Sin precarga: son ~120 KB (normal + cursiva) que en movil competian con la foto del hero (el LCP). El titulo
  // se pinta al tiro con un respaldo de medidas ajustadas y cambia a Newsreader apenas llega, sin saltos.
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(clientEnv.NEXT_PUBLIC_SITE_URL),
  title: { default: seoTitle(SITE_NAME), template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: BASE_KEYWORDS,
  authors: [{ name: SITE_AUTHOR, url: clientEnv.NEXT_PUBLIC_SITE_URL }],
  creator: SITE_AUTHOR,
  publisher: SITE_AUTHOR,
  category: "Bienes raíces",
  // Indexable por defecto; el panel y el ingreso lo desactivan en sus propios layouts.
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  formatDetection: { telephone: false, email: false, address: false },
  ...socialMetadata({ title: SITE_NAME, description: SITE_DESCRIPTION, url: "/" }),
  icons: {
    icon: [
      { url: "/images/favicon/favicon.ico", sizes: "any" },
      { url: "/images/favicon/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/images/favicon/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/images/favicon/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  manifest: "/images/favicon/site.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#008ce9",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      // El desplazamiento suave es para las secciones del home; al cambiar de pagina Next lo desactiva.
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} h-full antialiased`}
    >
      <head>
        {/* Imagen representativa para herramientas que aun leen image_src (ademas de og:image). */}
        <link rel="image_src" href={`${clientEnv.NEXT_PUBLIC_SITE_URL}${OG_IMAGE.url}`} />
      </head>
      <body className="flex min-h-full flex-col">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
