import { LocalizedHome, localizedHomeMetadata } from "@/features/public/localized-routes";

export const generateMetadata = () => localizedHomeMetadata("de");

export default function Page() {
  return <LocalizedHome lang="de" />;
}
