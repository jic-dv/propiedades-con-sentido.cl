import type { Metadata } from "next";
import { Suspense } from "react";
import MobileNav from "@/features/panel/mobile-nav";
import { NAV_ITEMS } from "@/features/panel/nav";
import Indicators from "@/features/indicators/indicators";
import TopBar from "@/features/panel/top-bar";
import Sidebar from "@/features/panel/sidebar";
import PanelThemeScope from "@/features/panel/theme-scope";
import SidebarThemePicker from "@/features/panel/sidebar-theme-picker";
import { SIDEBAR_COOKIE, parseSidebarTheme } from "@/features/panel/sidebar-theme";
import { cookies } from "next/headers";
import { countNewRequests } from "@/features/requests/queries";
import { countUnreadVisits } from "@/features/visits/queries";
import { can, requireActiveUser } from "@/lib/auth/dal";
import PanelSplash from "@/features/panel/panel-splash";
import InstallBanner from "@/features/panel/install-banner";
import AutoRefresh from "@/features/panel/auto-refresh";
import FlashToast from "@/shared/components/ui/flash-toast";

export const metadata: Metadata = { robots: { index: false, follow: false } };

async function Shell({ children }: { children: React.ReactNode }) {
  const user = await requireActiveUser();
  const all = can(user, "clients.manage_all");
  const seesRequests = all || can(user, "clients.manage_own");
  const newRequests = seesRequests ? await countNewRequests({ all, userId: user.id }) : 0;
  const newVisits = seesRequests ? await countUnreadVisits({ all, userId: user.id }) : 0;
  const items = NAV_ITEMS.filter((i) => !i.anyOf || i.anyOf.some((p) => can(user, p))).map(
    ({ href, label, group }) => ({
      href,
      label,
      group,
      badge:
        href === "/panel/solicitudes-contacto"
          ? newRequests
          : href === "/panel/agenda-visitas"
            ? newVisits
            : 0,
    }),
  );
  const theme = parseSidebarTheme((await cookies()).get(SIDEBAR_COOKIE)?.value);
  const name = `${user.firstName} ${user.lastName}`.trim();

  return (
    <div className="flex min-h-screen flex-col bg-white print:bg-white">
      <InstallBanner />
      <PanelThemeScope
        initial={theme}
        className="flex flex-1 flex-col bg-white lg:flex-row print:bg-white"
      >
        <Suspense>
          <FlashToast />
        </Suspense>
        <AutoRefresh pending={newRequests + newVisits} />
        <MobileNav
          items={items}
          name={name}
          role={user.role.name}
          firstName={user.firstName}
          lastName={user.lastName}
          avatarKey={user.avatarKey}
          initialTheme={theme}
        />
        <Sidebar
          items={items}
          name={name}
          role={user.role.name}
          firstName={user.firstName}
          lastName={user.lastName}
          avatarKey={user.avatarKey}
          initialTheme={theme}
        />
        <SidebarThemePicker initial={theme} />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            name={name}
            role={user.role.name}
            firstName={user.firstName}
            lastName={user.lastName}
            avatarKey={user.avatarKey}
            indicators={
              <Suspense fallback={null}>
                <Indicators />
              </Suspense>
            }
          />
          <main className="mx-auto w-full max-w-6xl flex-1 animate-[auth-in_0.5s_cubic-bezier(0.22,1,0.36,1)_both] px-4 py-6 lg:px-8 lg:py-10 print:max-w-none print:animate-none print:p-0">
            {children}
          </main>
        </div>
      </PanelThemeScope>
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PanelSplash />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
