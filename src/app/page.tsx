import type { Metadata } from "next";
import Home, { homeMetadata } from "@/features/public/home";

export async function generateMetadata(): Promise<Metadata> {
  return homeMetadata("es");
}

export default function Page() {
  return <Home lang="es" />;
}
