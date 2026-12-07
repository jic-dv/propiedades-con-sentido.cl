import type { Metadata } from "next";
import { TERMS } from "@/features/legal/documents";
import LegalPage from "@/features/legal/legal-page";
import { IS_LEGAL_DRAFT } from "@/features/legal/version";
import { seoDescription, socialMetadata } from "@/lib/seo";

const DESCRIPTION = seoDescription(
  "Términos y condiciones de uso del sitio de Propiedades con Sentido, corredora de propiedades boutique en Chile.",
  "Lee las condiciones con calma: si tienes dudas, escríbenos y te respondemos personalmente.",
);

export const metadata: Metadata = {
  title: TERMS.title,
  description: DESCRIPTION,
  alternates: { canonical: "/terminos" },
  ...socialMetadata({
    title: TERMS.title,
    description: DESCRIPTION,
    url: "/terminos",
  }),
  // Un borrador no debe aparecer en buscadores.
  robots: IS_LEGAL_DRAFT ? { index: false, follow: true } : undefined,
};

export default function Page() {
  return <LegalPage doc={TERMS} />;
}
