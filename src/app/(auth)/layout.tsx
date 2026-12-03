import type { Metadata } from "next";
import Link from "next/link";
import { LuArrowLeft, LuBuilding2, LuInbox, LuUsers } from "react-icons/lu";
import BrandLogo, { BrandMark } from "@/features/public/brand-logo";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const HIGHLIGHTS = [
  { icon: LuBuilding2, text: "Publica y gestiona tus propiedades" },
  { icon: LuUsers, text: "Da seguimiento a tus clientes" },
  { icon: LuInbox, text: "Responde las solicitudes al instante" },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen flex-1 lg:grid-cols-[1.05fr_1fr]">
      <aside className="bg-accent relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex">
        <BrandMark className="pointer-events-none absolute -right-24 -bottom-24 size-[34rem] opacity-[0.12]" />
        <div
          aria-hidden="true"
          className="from-brand-blue via-brand-green to-brand-pink absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r"
        />
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-2 text-sm text-white/80 transition-colors hover:text-white"
        >
          <LuArrowLeft aria-hidden="true" className="size-4" />
          Volver al sitio
        </Link>
        <div className="relative flex max-w-md flex-col gap-8">
          <p className="font-display text-4xl leading-tight">
            Tu próxima decisión inmobiliaria merece sentido.
          </p>
          <ul className="flex flex-col gap-4">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-white/85">
                <span className="grid size-9 place-items-center rounded-full bg-white/10">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/80">
          Propiedades con Sentido · Gestión inmobiliaria
        </p>
      </aside>

      <main className="bg-surface relative flex flex-col items-center justify-center px-4 py-10">
        <div className="mb-8 flex w-full max-w-md items-center justify-between lg:hidden">
          <BrandLogo />
          <Link href="/" className="text-muted hover:text-ink text-sm transition-colors">
            Volver al sitio
          </Link>
        </div>
        <div className="border-line shadow-soft flex w-full max-w-md animate-[auth-in_0.6s_cubic-bezier(0.22,1,0.36,1)_both] flex-col gap-6 rounded-[2rem] border bg-white p-7 sm:p-9">
          <div className="hidden lg:block">
            <BrandLogo />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
