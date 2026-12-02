import type { Metadata } from "next";
import { Suspense } from "react";
import { LuLogOut } from "react-icons/lu";
import { signOutAction } from "@/features/auth/actions";
import { NAV_ITEMS } from "@/features/panel/nav";
import BrandLogo from "@/features/public/brand-logo";
import PanelNav from "@/features/panel/panel-nav";
import { can, requireActiveUser } from "@/lib/auth/dal";
import Button from "@/shared/components/ui/button";

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function Shell({ children }: { children: React.ReactNode }) {
  const user = await requireActiveUser();
  const items = NAV_ITEMS.filter((i) => !i.anyOf || i.anyOf.some((p) => can(user, p))).map(
    ({ href, label }) => ({ href, label }),
  );

  return (
    <div className="bg-surface flex min-h-screen flex-col lg:flex-row">
      <aside className="border-line flex flex-col border-b bg-white lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:flex-col lg:items-start lg:py-5">
          <BrandLogo />
          <p className="text-muted text-sm lg:hidden">{user.firstName}</p>
        </div>
        <div className="px-3 pb-3 lg:pb-5">
          <PanelNav items={items} />
        </div>
        <div className="border-line mt-auto hidden border-t p-4 lg:block">
          <div className="bg-surface-2 mb-3 flex items-center gap-3 rounded-2xl p-3">
            <span
              aria-hidden="true"
              className="bg-accent grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold text-white"
            >
              {user.firstName.charAt(0)}
              {user.lastName.charAt(0)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-muted truncate text-xs">{user.role.name}</p>
            </div>
          </div>
          <form action={signOutAction}>
            <Button type="submit" variant="secondary" className="w-full">
              <LuLogOut aria-hidden="true" className="size-4" />
              Cerrar sesión
            </Button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="border-line flex justify-end border-b bg-white px-4 py-2 lg:hidden">
          <form action={signOutAction}>
            <Button type="submit" variant="ghost">
              <LuLogOut aria-hidden="true" className="size-4" />
              Cerrar sesión
            </Button>
          </form>
        </div>
        <main className="mx-auto w-full max-w-6xl flex-1 animate-[auth-in_0.5s_cubic-bezier(0.22,1,0.36,1)_both] px-4 py-6 lg:px-8 lg:py-10">
          {children}
        </main>
      </div>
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
