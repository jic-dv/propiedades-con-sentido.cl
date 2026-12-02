import type { MetadataRoute } from "next";
import { clientEnv } from "@/lib/env/client";

export default function robots(): MetadataRoute.Robots {
  const site = clientEnv.NEXT_PUBLIC_SITE_URL;
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/panel", "/ingresar", "/registro", "/auth/"] },
    ],
    sitemap: `${site}/sitemap.xml`,
  };
}
