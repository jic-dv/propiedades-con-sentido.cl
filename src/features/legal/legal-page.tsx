import { hasPlaceholders } from "./entity";
import type { LegalDocument } from "./documents";
import { IS_LEGAL_DRAFT, LEGAL_VERSION } from "./version";

export default function LegalPage({ doc }: { doc: LegalDocument }) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold">{doc.title}</h1>
        <p className="text-muted">{doc.intro}</p>
        <p className="text-muted text-sm">Versión: {LEGAL_VERSION}</p>
      </header>
      {IS_LEGAL_DRAFT ? (
        <p role="note" className="bg-warn-soft text-warn rounded-lg p-4 text-sm">
          Borrador pendiente de revisión legal: este texto aún no es definitivo
          {hasPlaceholders() ? " y los datos entre < > deben completarse" : ""}.
        </p>
      ) : null}
      {doc.sections.map((s) => (
        <section key={s.id} aria-labelledby={s.id} className="flex flex-col gap-2">
          <h2 id={s.id} className="text-xl font-semibold">
            {s.heading}
          </h2>
          {s.paragraphs?.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {s.items ? (
            <ul className="list-disc space-y-1 pl-6">
              {s.items.map((it, i) => (
                <li key={i}>{it}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </main>
  );
}
