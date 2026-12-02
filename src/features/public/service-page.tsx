import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "@/features/contact/contact-form";
import { getSection } from "./queries";

const eyebrow = "text-brand-blue-text text-xs font-semibold tracking-[0.25em] uppercase";
const dots = ["bg-brand-blue", "bg-brand-orange", "bg-brand-green"] as const;

export async function serviceMetadata(pageKey: string, path: string): Promise<Metadata> {
  const seo = await getSection(pageKey, "seo");
  const title = seo.content.title ?? "";
  const description = seo.content.description ?? "";
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, type: "website", locale: "es_CL", url: path },
  };
}

/** Pagina de servicio con contenido del CMS: portada, que incluye, pasos y formulario de contacto. */
export default async function ServicePage({ pageKey, label }: { pageKey: string; label: string }) {
  const [hero, includes, steps, cta] = await Promise.all([
    getSection(pageKey, "hero"),
    getSection(pageKey, "includes"),
    getSection(pageKey, "steps"),
    getSection(pageKey, "cta"),
  ]);
  const items = (includes.content.items ?? "")
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);

  return (
    <main className="flex flex-1 flex-col">
      <section className="from-surface-2 border-line border-b bg-gradient-to-br via-white to-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-16 sm:py-24">
          <nav aria-label="Ruta" className="text-sm">
            <Link
              href="/"
              className="text-accent inline-flex min-h-11 items-center underline-offset-4 hover:underline"
            >
              Inicio
            </Link>
          </nav>
          <p className={eyebrow}>{label}</p>
          <h1 className="font-display text-ink max-w-3xl text-4xl leading-[1.1] font-medium tracking-tight text-balance sm:text-5xl lg:text-6xl">
            {hero.content.title}
          </h1>
          {hero.content.intro ? (
            <p className="text-ink/80 max-w-2xl text-lg leading-relaxed">{hero.content.intro}</p>
          ) : null}
          <div className="pt-2">
            <Link
              href="#consulta"
              className="bg-accent shadow-soft inline-flex min-h-12 items-center rounded-full px-7 text-base font-medium text-white transition-all hover:brightness-125"
            >
              Conversemos
            </Link>
          </div>
        </div>
      </section>

      {includes.visible && items.length > 0 ? (
        <section aria-labelledby="incluye" className="mx-auto w-full max-w-6xl px-4 py-16">
          <h2 id="incluye" className="font-display text-ink mb-8 text-3xl font-medium sm:text-4xl">
            {includes.content.title}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {items.map((item) => (
              <li
                key={item}
                className="border-line shadow-card flex items-start gap-3 rounded-2xl border bg-white p-5"
              >
                <span className="bg-accent-soft text-accent mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full">
                  <svg
                    viewBox="0 0 24 24"
                    className="size-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                </span>
                <span className="text-ink">{item}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {steps.visible ? (
        <section aria-labelledby="pasos" className="bg-surface-2 border-line border-y">
          <div className="mx-auto w-full max-w-6xl px-4 py-16">
            <h2 id="pasos" className="font-display text-ink mb-8 text-3xl font-medium sm:text-4xl">
              {steps.content.title}
            </h2>
            <ol className="grid gap-5 md:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <li
                  key={n}
                  className="border-line shadow-card flex flex-col gap-3 rounded-3xl border bg-white p-6"
                >
                  <span
                    aria-hidden="true"
                    className={`${dots[n - 1]} flex size-10 items-center justify-center rounded-full text-lg font-semibold text-white`}
                  >
                    {n}
                  </span>
                  <h3 className="text-ink text-lg font-semibold">{steps.content[`s${n}_title`]}</h3>
                  <p className="text-muted">{steps.content[`s${n}_text`]}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

      {cta.visible ? (
        <section id="consulta" aria-labelledby="consulta-titulo" className="scroll-mt-20">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <p className={eyebrow}>Contacto</p>
              <h2
                id="consulta-titulo"
                className="font-display text-ink text-3xl font-medium sm:text-4xl"
              >
                {cta.content.title}
              </h2>
              {cta.content.body ? <p className="text-ink/80 text-lg">{cta.content.body}</p> : null}
            </div>
            <div className="border-line shadow-soft rounded-3xl border bg-white p-6 sm:p-8">
              <ContactForm />
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
