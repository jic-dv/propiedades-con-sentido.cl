import { LocalizedShell } from "@/features/public/localized-routes";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <LocalizedShell lang="pt">{children}</LocalizedShell>;
}
