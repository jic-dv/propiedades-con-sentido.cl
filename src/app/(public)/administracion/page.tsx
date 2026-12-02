import ServicePage, { serviceMetadata } from "@/features/public/service-page";

export function generateMetadata() {
  return serviceMetadata("administracion", "/administracion");
}

export default function Page() {
  return <ServicePage pageKey="administracion" label="Administración" />;
}
