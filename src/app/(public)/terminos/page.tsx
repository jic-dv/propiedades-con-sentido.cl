import type { Metadata } from "next";
import { TERMS } from "@/features/legal/documents";
import LegalPage from "@/features/legal/legal-page";
import { IS_LEGAL_DRAFT } from "@/features/legal/version";

export const metadata: Metadata = {
  title: TERMS.title,
  alternates: { canonical: "/terminos" },
  // Un borrador no debe aparecer en buscadores.
  robots: IS_LEGAL_DRAFT ? { index: false, follow: true } : undefined,
};

export default function Page() {
  return <LegalPage doc={TERMS} />;
}
