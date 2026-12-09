import {
  LocalizedPropertyPage,
  localizedPropertyMetadata,
  localizedSlugParams,
} from "@/features/public/localized-routes";

export const generateStaticParams = localizedSlugParams;

export const generateMetadata = ({ params }: { params: Promise<{ slug: string }> }) =>
  localizedPropertyMetadata("pt", params);

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return <LocalizedPropertyPage lang="pt" params={params} />;
}
