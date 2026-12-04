import { connection } from "next/server";
import { LuBadgeCheck, LuHash, LuMail, LuMapPin } from "react-icons/lu";
import { Reveal, RevealItem } from "@/features/public/motion/reveal";
import { getSection } from "@/features/public/queries";
import Avatar from "@/shared/components/ui/avatar";
import ContactMember from "./contact-member";
import { TEAM_TITLES } from "./constants";
import { listPublicTeam } from "./queries";

/**
 * Seccion publica "Nuestro equipo". Cada tarjeta muestra solo datos profesionales autorizados por la
 * administracion: foto, cargo, nombre, comunas, codigo y el medio de contacto oficial.
 */
export default async function TeamSection() {
  // Dinamica: quien entra o sale del equipo se ve en la siguiente visita, sin esperar a regenerar la pagina.
  await connection();
  const [section, team] = await Promise.all([getSection("inicio", "team"), listPublicTeam()]);
  if (!section.visible || team.length === 0) return null;
  return (
    <section
      id="equipo"
      aria-labelledby="equipo-titulo"
      className="bg-surface border-line border-t"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-20">
        <Reveal className="flex max-w-2xl flex-col gap-4">
          <p className="text-brand-blue-text flex items-center gap-3 text-xs font-semibold tracking-[0.3em] uppercase">
            <span aria-hidden="true" className="bg-brand-orange h-px w-8" />
            {section.content.eyebrow}
          </p>
          <h2
            id="equipo-titulo"
            className="font-display text-ink text-4xl leading-tight font-medium text-balance sm:text-5xl"
          >
            {section.content.title}
          </h2>
          {section.content.intro ? (
            <p className="text-ink/75 text-lg leading-relaxed">{section.content.intro}</p>
          ) : null}
        </Reveal>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((m, i) => {
            const t = TEAM_TITLES[m.title];
            const name = `${m.firstName} ${m.lastName}`;
            return (
              <RevealItem
                key={m.id}
                delay={i * 0.06}
                className="border-line shadow-card flex flex-col overflow-hidden rounded-[1.75rem] border bg-white"
              >
                <article aria-label={name} className="flex h-full flex-col">
                  <div className="bg-accent-soft flex aspect-square items-center justify-center overflow-hidden">
                    <Avatar
                      avatarKey={m.avatarKey}
                      firstName={m.firstName}
                      lastName={m.lastName}
                      className="size-full rounded-none! text-6xl"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-6">
                    <h3 className="text-brand-blue-text text-xs font-semibold tracking-[0.25em] uppercase">
                      {t.heading}
                    </h3>
                    <p className="bg-ok-soft text-ok inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                      <LuBadgeCheck aria-hidden="true" className="size-4" />
                      {t.badge}
                    </p>
                    <div>
                      <p className="font-display text-ink text-2xl">{name}</p>
                      <p className="text-muted text-sm">{t.label}</p>
                    </div>
                    <dl className="text-ink/80 flex flex-col gap-1.5 text-sm">
                      <div className="flex gap-2">
                        <dt className="sr-only">Comunas</dt>
                        <LuMapPin
                          aria-hidden="true"
                          className="text-brand-blue-text mt-0.5 size-4 shrink-0"
                        />
                        <dd>{m.communes.join(", ")}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="sr-only">Código de identificación</dt>
                        <LuHash
                          aria-hidden="true"
                          className="text-brand-blue-text mt-0.5 size-4 shrink-0"
                        />
                        <dd className="font-mono">{m.code}</dd>
                      </div>
                      {m.email ? (
                        <div className="flex gap-2">
                          <dt className="sr-only">Correo institucional</dt>
                          <LuMail
                            aria-hidden="true"
                            className="text-brand-blue-text mt-0.5 size-4 shrink-0"
                          />
                          <dd className="min-w-0 break-words">
                            <a
                              href={`mailto:${m.email}`}
                              className="underline-offset-4 hover:underline"
                            >
                              {m.email}
                            </a>
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                    {m.form ? (
                      <div className="mt-auto pt-2">
                        <ContactMember id={m.id} name={name} />
                      </div>
                    ) : null}
                  </div>
                </article>
              </RevealItem>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
