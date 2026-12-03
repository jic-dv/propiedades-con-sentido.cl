import { RowsSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CMS_PAGES, DEFAULT_LOCALE } from "@/features/cms/registry";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import Badge from "@/shared/components/ui/badge";
import PageHeader from "@/shared/components/ui/page-header";

export const metadata: Metadata = { title: "Contenidos" };

async function Content() {
  await requirePermission("cms.manage");
  const supabase = await createClient();
  const { data } = await supabase
    .from("cms_sections")
    .select("page_key, section_key, is_published, updated_at")
    .eq("locale", DEFAULT_LOCALE);
  const stored = new Map((data ?? []).map((r) => [`${r.page_key}/${r.section_key}`, r]));

  return (
    <div className="flex flex-col gap-8">
      {CMS_PAGES.map((page) => (
        <section key={page.key} aria-labelledby={`p-${page.key}`} className="flex flex-col gap-3">
          <h2 id={`p-${page.key}`} className="text-lg font-semibold">
            {page.label}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {page.sections.map((s) => {
              const row = stored.get(`${page.key}/${s.key}`);
              return (
                <li
                  key={s.key}
                  className="border-line shadow-card shadow-card flex flex-col gap-2 rounded-2xl border bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/panel/contenidos/${page.key}/${s.key}`}
                      className="font-medium underline"
                    >
                      {s.label}
                    </Link>
                    {!row ? (
                      <Badge>Por defecto</Badge>
                    ) : row.is_published ? (
                      <Badge tone="ok">Publicado</Badge>
                    ) : (
                      <Badge tone="warn">Oculto</Badge>
                    )}
                  </div>
                  <p className="text-muted text-sm">{s.description}</p>
                  {row ? (
                    <p className="text-muted text-xs">
                      Editado el {new Date(row.updated_at).toLocaleDateString("es-CL")}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function Page() {
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <PageHeader
        title="Contenidos"
        description="Textos de la web. Las imágenes de propiedades se gestionan en Propiedades."
      />
      <Suspense fallback={<RowsSkeleton label="Cargando contenidos" />}>
        <Content />
      </Suspense>
    </div>
  );
}
