import { LuBadgeCheck, LuMail, LuMapPin } from "react-icons/lu";
import { Reveal, RevealItem } from "@/features/public/motion/reveal";
import { getSectionT } from "@/features/public/localized";
import { DEFAULT_LANG, type Lang } from "@/lib/i18n/config";
import { getT } from "@/lib/i18n/server";
import { clientEnv } from "@/lib/env/client";
import Avatar from "@/shared/components/ui/avatar";
import ContactMember from "./contact-member";
import { listPublicTeam } from "./queries";

/**
 * Seccion publica "Nuestro equipo". Cada tarjeta muestra solo datos profesionales autorizados por la
 * administracion: foto, cargo, nombre, comunas y el medio de contacto oficial. El codigo del integrante es
 * interno (solo se ve en el CRM) y nunca se publica.
 */
export default async function TeamSection({ lang = DEFAULT_LANG }: { lang?: Lang }) {
  const t = getT(lang);
  const [section, team] = await Promise.all([
    getSectionT(lang, "inicio", "team"),
    listPublicTeam(),
  ]);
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
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((m, i) => {
            const name = `${m.firstName} ${m.lastName}`;
            return (
              <RevealItem
                key={m.id}
                delay={i * 0.06}
                className="border-line shadow-card flex flex-col overflow-hidden rounded-[1.75rem] border bg-white"
              >
                <article aria-label={name} className="flex h-full flex-col">
                  <div className="bg-accent-soft flex aspect-square items-center justify-center overflow-hidden">
                    {m.photoKey ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`${clientEnv.NEXT_PUBLIC_IMAGES_BASE_URL}/${m.photoKey}`}
                        alt={name}
                        title={name}
                        width={800}
                        height={800}
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : (
                      <Avatar
                        avatarKey={m.avatarKey}
                        firstName={m.firstName}
                        lastName={m.lastName}
                        className="size-full rounded-none! text-6xl"
                      />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-6">
                    <h3 className="text-brand-blue-text text-xs font-semibold tracking-[0.25em] uppercase">
                      {t("Equipo PCS")}
                    </h3>
                    <p className="bg-pcs-green inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold text-white">
                      <LuBadgeCheck aria-hidden="true" className="size-4" />
                      {t("Verificado por PCS")}
                    </p>
                    <div>
                      <p className="font-display text-ink text-2xl">{name}</p>
                      <p className="text-muted text-base">{t(m.title)}</p>
                    </div>
                    <dl className="text-ink/80 flex flex-col gap-1.5 text-base">
                      <div className="flex gap-2">
                        <dt className="sr-only">{t("Comunas")}</dt>
                        <LuMapPin
                          aria-hidden="true"
                          className="text-brand-blue-text mt-0.5 size-4 shrink-0"
                        />
                        <dd>{m.communes.join(", ")}</dd>
                      </div>
                      {m.email ? (
                        <div className="flex gap-2">
                          <dt className="sr-only">{t("Correo institucional")}</dt>
                          <LuMail
                            aria-hidden="true"
                            className="text-brand-blue-text mt-0.5 size-4 shrink-0"
                          />
                          <dd className="min-w-0 break-words">
                            <a
                              href={`mailto:${m.email}`}
                              title={t("Escribir a {name}", { name })}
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
