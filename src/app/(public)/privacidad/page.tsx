import type { Metadata } from "next";
import { PRIVACY } from "@/features/legal/documents";
import LegalPage from "@/features/legal/legal-page";
import { IS_LEGAL_DRAFT } from "@/features/legal/version";
import { seoDescription, socialMetadata } from "@/lib/seo";

const DESCRIPTION = seoDescription(
  "Política de privacidad de Propiedades con Sentido: cómo tratamos y protegemos tus datos personales.",
  "Lee las condiciones con calma: si tienes dudas, escríbenos y te respondemos personalmente.",
);

export const metadata: Metadata = {
  title: PRIVACY.title,
  description: DESCRIPTION,
  alternates: { canonical: "/privacidad" },
  ...socialMetadata({
    title: PRIVACY.title,
    description: DESCRIPTION,
    url: "/privacidad",
  }),
  robots: IS_LEGAL_DRAFT ? { index: false, follow: true } : undefined,
};

export default function Page() {
  return <LegalPage doc={PRIVACY} />;
}
