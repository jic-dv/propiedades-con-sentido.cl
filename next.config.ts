import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const origin = (value: string | undefined) => {
  try {
    return value ? new URL(value).origin : null;
  } catch {
    return null;
  }
};
const TURNSTILE = "https://challenges.cloudflare.com";
const VIDEO_FRAMES = [
  "https://www.youtube-nocookie.com",
  "https://player.vimeo.com",
  "https://drive.google.com",
  "https://www.loom.com",
  "https://www.dailymotion.com",
  "https://www.tiktok.com",
  "https://www.instagram.com",
  "https://player.cloudinary.com",
].join(" ");
const OSM_TILES = "https://tile.openstreetmap.org";
// Origenes externos: imagenes publicas (R2) y el endpoint al que el navegador sube con URL firmada.
const imagesOrigin = origin(process.env.NEXT_PUBLIC_IMAGES_BASE_URL);
const storageOrigin = origin(process.env.STORAGE_ENDPOINT);
const httpsSite = process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") ?? false;

// CSP sin nonces: los nonces obligan a renderizar todo de forma dinamica y son incompatibles con Cache Components
// y el prerender de la web publica. Por eso scripts y estilos en linea se permiten ('unsafe-inline'); el resto
// (origenes, formularios, iframes, objetos, base) queda cerrado. CSP_REPORT_ONLY=1 la deja solo en modo reporte.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${TURNSTILE}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Teselas del mapa de la ficha (OpenStreetMap) ademas de las fotos propias. `blob:` permite la vista previa de la
  // imagen recien elegida en el navegador (antes de subirla).
  `img-src 'self' data: blob: ${imagesOrigin ?? ""} ${OSM_TILES} https://res.cloudinary.com`.trim(),
  // Videos de testimonios: archivos https pegados en el CRM y reproductores de los servicios admitidos.
  "media-src 'self' https:",
  "font-src 'self'",
  `connect-src 'self' ${TURNSTILE} ${storageOrigin ?? ""}${isDev ? " ws: http://localhost:*" : ""}`.trim(),
  `frame-src ${TURNSTILE} ${VIDEO_FRAMES}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(httpsSite && !isDev ? ["upgrade-insecure-requests"] : []),
].join("; ");
const cspHeader =
  process.env.CSP_REPORT_ONLY === "1"
    ? "Content-Security-Policy-Report-Only"
    : "Content-Security-Policy";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: cspHeader, value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
  // El listado de propiedades vive en la portada; la ruta antigua redirige a esa seccion.
  async redirects() {
    // Landing de una sola pagina: las antiguas paginas de seccion llevan a su ancla en el home.
    return [
      { source: "/propiedades", destination: "/#propiedades", permanent: true },
      { source: "/administracion", destination: "/#administracion", permanent: true },
      { source: "/inversiones", destination: "/#inversiones", permanent: true },
    ];
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
