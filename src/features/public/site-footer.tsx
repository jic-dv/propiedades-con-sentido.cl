import { cacheLife } from "next/cache";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa6";
import { LuArrowRight, LuMail, LuMapPin, LuPhone } from "react-icons/lu";
import BrandLogo from "./brand-logo";
import { Reveal } from "./motion/reveal";
import { getSection } from "./queries";

const EXPLORE = [
  { href: "/#propiedades", label: "Propiedades" },
  { href: "/#nosotros", label: "Nosotros" },
  { href: "/#contacto", label: "Contacto" },
];

const SERVICES = [
  { href: "/#servicios", label: "Compra y venta" },
  { href: "/#administracion", label: "Administración de arriendos" },
  { href: "/#inversiones", label: "Inversiones" },
];

const LEGAL = [
  { href: "/terminos", label: "Términos y condiciones" },
  { href: "/privacidad", label: "Política de privacidad" },
  { href: "/ingresar", label: "Acceso ejecutivos" },
];

const link =
  "text-ink/75 hover:text-ink group inline-flex min-h-10 items-center gap-1.5 text-sm transition-colors";

const heading = "text-ink mb-3 text-xs font-semibold tracking-[0.22em] uppercase";

function Column({
  title,
  label,
  items,
}: {
  title: string;
  label: string;
  items: { href: string; label: string }[];
}) {
  return (
    <nav aria-label={label} className="flex flex-col">
      <p className={heading}>{title}</p>
      {items.map((n) => (
        <Link key={n.href} href={n.href} title={n.label} className={link}>
          <span className="bg-brand-blue/0 group-hover:bg-brand-blue h-px w-0 transition-all duration-300 group-hover:w-3" />
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

// El año se calcula dentro de una funcion cacheada: `new Date()` suelto no se puede prerenderizar.
async function currentYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

/** Pie de pagina:invitacion a contactar, datos de contacto del CMS, secciones y enlaces legales. */
export default async function SiteFooter() {
  const contact = await getSection("inicio", "contact");
  const email = contact.content.email?.trim();
  const phone = contact.content.phone?.trim();
  const address = contact.content.address?.trim();
  const digits = (phone ?? "").replace(/\D/g, "");
  const whatsapp = digits.length >= 8 ? `https://wa.me/${digits}` : null;
  const year = await currentYear();

  const contactItem =
    "text-ink/80 hover:text-ink flex min-h-10 items-center gap-3 text-sm transition-colors";
  const iconBox =
    "bg-brand-blue/10 text-brand-blue-text grid size-8 shrink-0 place-items-center rounded-full";

  return (
    <footer className="bg-surface-2 border-line relative mt-8 overflow-hidden border-t">
      <div
        aria-hidden="true"
        className="from-brand-blue via-brand-green to-brand-pink absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r"
      />

      <div className="mx-auto w-full max-w-6xl px-4 pt-14">
        <Reveal>
          <div className="bg-accent flex flex-col items-start justify-between gap-6 rounded-[1.75rem] p-7 text-white sm:p-9 md:flex-row md:items-center">
            <div className="max-w-xl">
              <p className="font-display text-2xl leading-snug sm:text-3xl">
                ¿Listo para encontrar tu próxima propiedad?
              </p>
              <p className="mt-2 text-sm text-white/75">
                Cuéntanos qué necesitas y un ejecutivo te acompaña de principio a fin.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/#contacto"
                title="Contáctanos"
                className="text-ink hover:bg-surface-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold transition-colors"
              >
                Contáctanos
                <LuArrowRight aria-hidden="true" className="icon-hover size-4" />
              </Link>
              {whatsapp ? (
                <a
                  href={whatsapp}
                  title="Escríbenos por WhatsApp"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/40 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <FaWhatsapp aria-hidden="true" className="icon-hover size-4" />
                  WhatsApp
                </a>
              ) : null}
            </div>
          </div>
        </Reveal>

        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1.2fr_1.1fr_1.4fr]">
          <Reveal className="flex flex-col gap-4 sm:col-span-2 lg:col-span-1">
            <BrandLogo />
            <p className="font-display text-ink max-w-xs text-lg italic">
              Una marca boutique. Un equipo que te acompaña.
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <Column title="Explorar" label="Secciones" items={EXPLORE} />
          </Reveal>
          <Reveal delay={0.1}>
            <Column title="Servicios" label="Servicios" items={SERVICES} />
          </Reveal>
          <Reveal delay={0.15}>
            <Column title="Legal" label="Legal" items={LEGAL} />
          </Reveal>
          <Reveal delay={0.2}>
            <div className="flex flex-col">
              <p className={heading}>Contacto</p>
              {email ? (
                <a href={`mailto:${email}`} title={`Escríbenos a ${email}`} className={contactItem}>
                  <span className={iconBox}>
                    <LuMail aria-hidden="true" className="size-4" />
                  </span>
                  <span className="break-all">{email}</span>
                </a>
              ) : null}
              {phone ? (
                <a href={`tel:+${digits}`} title={`Llámanos al ${phone}`} className={contactItem}>
                  <span className={iconBox}>
                    <LuPhone aria-hidden="true" className="size-4" />
                  </span>
                  {phone}
                </a>
              ) : null}
              {address ? (
                <p className="text-ink/80 flex items-start gap-3 py-2 text-sm">
                  <span className={iconBox}>
                    <LuMapPin aria-hidden="true" className="size-4" />
                  </span>
                  <span className="pt-1">{address}</span>
                </p>
              ) : null}
              {!email && !phone && !address ? (
                <Link href="/#contacto" title="Formulario de contacto" className={link}>
                  Escríbenos desde el formulario
                </Link>
              ) : null}
            </div>
          </Reveal>
        </div>
      </div>

      <div className="border-line border-t">
        <div className="text-muted mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs sm:flex-row">
          <p>© {year} Propiedades con Sentido · Gestión inmobiliaria</p>
          <p>Todos los derechos reservados</p>
        </div>
      </div>
    </footer>
  );
}
