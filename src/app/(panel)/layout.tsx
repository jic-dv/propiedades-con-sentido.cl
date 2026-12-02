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
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="border-line border-b bg-white lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:flex-col lg:items-start lg:py-5">
          <BrandLogo />
          <p className="text-muted text-sm lg:hidden">{user.firstName}</p>
        </div>
        <div className="px-3 pb-3 lg:pb-5">
          <PanelNav items={items} />
        </div>
        <div className="border-line hidden border-t p-4 lg:block">
          <p className="text-sm font-medium">
            {user.firstName} {user.lastName}
          </p>
          <p className="text-muted mb-3 text-sm">{user.role.name}</p>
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
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:px-8 lg:py-8">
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
