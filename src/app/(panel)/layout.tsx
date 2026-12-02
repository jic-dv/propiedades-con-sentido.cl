import type { Metadata } from "next";
import { Suspense } from "react";
import { LuLogOut } from "react-icons/lu";
import { signOutAction } from "@/features/auth/actions";
import MobileNav from "@/features/panel/mobile-nav";
import { NAV_ITEMS } from "@/features/panel/nav";
import PanelNav from "@/features/panel/panel-nav";
import { countNewRequests } from "@/features/requests/queries";
import BrandLogo from "@/features/public/brand-logo";
import { can, requireActiveUser } from "@/lib/auth/dal";
import AutoRefresh from "@/features/panel/auto-refresh";
import FlashToast from "@/shared/components/ui/flash-toast";

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function Shell({ children }: { children: React.ReactNode }) {
  const user = await requireActiveUser();
  const all = can(user, "clients.manage_all");
  const seesRequests = all || can(user, "clients.manage_own");
  const newRequests = seesRequests ? await countNewRequests({ all, userId: user.id }) : 0;
  const items = NAV_ITEMS.filter((i) => !i.anyOf || i.anyOf.some((p) => can(user, p))).map(
    ({ href, label }) => ({
      href,
      label,
      badge: href === "/panel/solicitudes" ? newRequests : 0,
    }),
  );
  const name = `${user.firstName} ${user.lastName}`.trim();
  const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`;

  return (
    <div className="flex min-h-screen flex-col bg-[oklch(0.975_0.012_250)] lg:flex-row print:bg-white">
      <Suspense>
        <FlashToast />
      </Suspense>
      <AutoRefresh pending={newRequests} />
      <MobileNav items={items} name={name} role={user.role.name} initials={initials} />
      <aside className="bg-accent hidden flex-col gap-6 p-5 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-72 lg:shrink-0 lg:overflow-y-auto print:hidden">
        <div
          aria-hidden="true"
          className="from-brand-blue via-brand-green to-brand-pink absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r"
        />
        <div className="px-2 pt-2">
          <BrandLogo tone="light" />
        </div>
        <PanelNav items={items} />
        <div className="mt-auto flex flex-col gap-3 border-t border-white/15 pt-4">
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-3">
            <span
              aria-hidden="true"
              className="text-accent grid size-10 shrink-0 place-items-center rounded-full bg-white text-sm font-semibold"
            >
              {initials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{name}</p>
              <p className="truncate text-xs text-white/70">{user.role.name}</p>
            </div>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-white/30 text-sm font-medium transition-colors hover:bg-white/10"
            >
              <LuLogOut aria-hidden="true" className="size-4" />
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-6xl flex-1 animate-[auth-in_0.5s_cubic-bezier(0.22,1,0.36,1)_both] px-4 py-6 lg:px-8 lg:py-10 print:max-w-none print:animate-none print:p-0">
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
