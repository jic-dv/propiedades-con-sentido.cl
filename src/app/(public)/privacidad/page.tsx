import type { Metadata } from "next";
import { PRIVACY } from "@/features/legal/documents";
import LegalPage from "@/features/legal/legal-page";
import { IS_LEGAL_DRAFT } from "@/features/legal/version";

export const metadata: Metadata = {
  title: PRIVACY.title,
  alternates: { canonical: "/privacidad" },
  robots: IS_LEGAL_DRAFT ? { index: false, follow: true } : undefined,
};

export default function Page() {
  return <LegalPage doc={PRIVACY} />;
}
