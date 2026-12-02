import ServicePage, { serviceMetadata } from "@/features/public/service-page";

export function generateMetadata() {
  return serviceMetadata("inversiones", "/inversiones");
}

export default function Page() {
  return <ServicePage pageKey="inversiones" label="Inversiones" />;
}
