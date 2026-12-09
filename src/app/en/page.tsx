import { LocalizedHome, localizedHomeMetadata } from "@/features/public/localized-routes";

export const generateMetadata = () => localizedHomeMetadata("en");

export default function Page() {
  return <LocalizedHome lang="en" />;
}
