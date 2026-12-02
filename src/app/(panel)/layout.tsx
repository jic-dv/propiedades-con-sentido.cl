import type { Metadata } from "next";
import { Suspense } from "react";
import { signOutAction } from "@/features/auth/actions";
import { requireActiveUser } from "@/lib/auth/dal";

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function Shell({ children }: { children: React.ReactNode }) {
  const user = await requireActiveUser();
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between border-b border-neutral-300 px-4 py-3">
        <p className="text-sm">
          {user.firstName} {user.lastName} · {user.role.name}
        </p>
        <form action={signOutAction}>
          <button type="submit" className="min-h-11 px-3 text-sm underline">
            Cerrar sesión
          </button>
        </form>
      </header>
      {children}
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
