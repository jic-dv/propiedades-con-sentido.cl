import { LocalizedHome, localizedHomeMetadata } from "@/features/public/localized-routes";

export const generateMetadata = () => localizedHomeMetadata("fr");

export default function Page() {
  return <LocalizedHome lang="fr" />;
}
