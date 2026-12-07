import type { MetadataRoute } from "next";
import { clientEnv } from "@/lib/env/client";

/**
 * Todo lo publico se puede rastrear (incluidos los buscadores con IA); el panel, el ingreso y las rutas internas
 * no. La imagen para compartir y llms.txt quedan permitidas de forma explicita.
 */
export default function robots(): MetadataRoute.Robots {
  const site = clientEnv.NEXT_PUBLIC_SITE_URL;
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/llms.txt"],
        disallow: [
          "/panel",
          "/ingresar",
          "/pendiente-aprobacion",
          "/restablecer-contrasena",
          "/auth/",
          "/api/",
        ],
      },
    ],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
