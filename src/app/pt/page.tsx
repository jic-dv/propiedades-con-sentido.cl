import { LocalizedHome, localizedHomeMetadata } from "@/features/public/localized-routes";

export const generateMetadata = () => localizedHomeMetadata("pt");

export default function Page() {
  return <LocalizedHome lang="pt" />;
}
