import type { Metadata } from "next";
import { Suspense } from "react";
import { LuFolderOpen, LuLink } from "react-icons/lu";
import { z } from "zod";
import { DRIVE_SECTIONS, SECTION_LABEL } from "@/features/drive/constants";
import DriveBrowser from "@/features/drive/drive-browser";
import { loadDrive } from "@/features/drive/queries";
import FormMessage from "@/features/auth/components/form-message";
import { can, requirePermission } from "@/lib/auth/dal";
import PageHeader from "@/shared/components/ui/page-header";
import { TableSkeleton } from "@/shared/components/ui/skeleton";
import TabsNav from "@/shared/components/ui/tabs-nav";
import { firstParam } from "@/shared/lib/list-params";

export const metadata: Metadata = { title: "Archivos" };

const BASE = "/panel/archivos";

async function Drive({
  searchParams,
}: {
  searchParams: PageProps<"/panel/archivos">["searchParams"];
}) {
  const user = await requirePermission("drive.read");
  const raw = await searchParams;
  const section = z.enum(DRIVE_SECTIONS).catch("links").parse(firstParam(raw.tab));
  const vista = z.enum(["tabla", "grilla"]).catch("tabla").parse(firstParam(raw.vista));
  const { folders, files, error } = await loadDrive(section);
  const view = vista === "grilla" ? `&vista=grilla` : "";

  return (
    <>
      <TabsNav
        label="Espacios de archivos"
        active={section}
        tabs={[
          {
            key: "links",
            label: SECTION_LABEL.links,
            href: `${BASE}?tab=links${view}`,
            icon: LuLink,
          },
          {
            key: "archivos",
            label: SECTION_LABEL.archivos,
            href: `${BASE}?tab=archivos${view}`,
            icon: LuFolderOpen,
          },
        ]}
      />
      {error ? <FormMessage ok={false} message="No se pudo cargar el contenido." /> : null}
      <DriveBrowser
        key={section}
        section={section}
        folders={folders}
        files={files}
        initialView={vista}
        perms={{
          create: can(user, "drive.create"),
          edit: can(user, "drive.edit"),
          remove: can(user, "drive.delete"),
        }}
      />
    </>
  );
}

export default function Page({ searchParams }: PageProps<"/panel/archivos">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Archivos"
        description="Carpetas y documentos de uso interno: links de interés y archivos de utilidad."
      />
      <Suspense fallback={<TableSkeleton label="Cargando archivos" />}>
        <Drive searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
