import { FormSkeleton } from "@/shared/components/ui/skeleton";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DEFAULT_LOCALE, findPage, findSection } from "@/features/cms/registry";
import { mergeContent } from "@/features/cms/schema";
import SectionForm from "@/features/cms/section-form";
import { requirePermission } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import PageHeader from "@/shared/components/ui/page-header";

export const metadata: Metadata = { title: "Editar contenido" };

async function Content({
  params,
}: {
  params: PageProps<"/panel/contenidos/[page]/[section]">["params"];
}) {
  await requirePermission("cms.manage");
  const { page, section: sectionKey } = await params;
  const pageDef = findPage(page);
  const section = findSection(page, sectionKey);
  if (!pageDef || !section) notFound();

  const supabase = await createClient();
  const { data } = await supabase
    .from("cms_sections")
    .select("content, is_published")
    .eq("page_key", page)
    .eq("section_key", sectionKey)
    .eq("locale", DEFAULT_LOCALE)
    .maybeSingle();

  return (
    <>
      <PageHeader
        back={{ href: "/panel/contenidos", label: "Volver a contenidos" }}
        title={section.label}
        description={`${pageDef.label}. ${section.description}`}
      />
      <SectionForm
        pageKey={page}
        section={section}
        locale={DEFAULT_LOCALE}
        values={mergeContent(section, data?.content)}
        published={data?.is_published ?? true}
      />
    </>
  );
}

export default function Page({ params }: PageProps<"/panel/contenidos/[page]/[section]">) {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Suspense fallback={<FormSkeleton label="Cargando sección" />}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}
