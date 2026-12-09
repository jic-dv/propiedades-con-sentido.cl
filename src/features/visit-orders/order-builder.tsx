"use client";

import { useState, useTransition } from "react";
import {
  LuBuilding2,
  LuDownload,
  LuFilePlus2,
  LuSignature,
  LuMapPin,
  LuPrinter,
  LuUserRound,
} from "react-icons/lu";
import PropertyImage from "@/features/properties/property-image";
import BrandLogo from "@/features/public/brand-logo";
import { Field, Group, Grid } from "@/features/properties/wizard/ui";
import { inputClass } from "@/shared/components/ui/input-class";
import Listbox from "@/shared/components/ui/listbox";
import { useToast } from "@/shared/components/ui/toaster";
import { formatRut, isValidRut } from "@/shared/lib/rut";
import { createVisitOrderAction } from "./actions";
import { longDate } from "./format";
import type { ClientOption, ExecutiveOption } from "./queries";

export type OrderProperty = {
  id: string;
  title: string;
  typeLabel: string;
  operationLabel: string;
  priceLabel: string;
  address: string;
  commune: string;
  coverKey: string | null;
  coverWidth: number | null;
  coverHeight: number | null;
};

type Order = { id: string; code: string };

/** Persona que firma como corredora en el texto legal y arbitro designado (igual que la orden original). */
const ARBITRATOR = "José Infante Cerda";

const NO_CLIENT = "";

/**
 * Orden de visita: formulario (cliente, ejecutivo, fecha, RUT) y el documento listo para imprimir o guardar como
 * PDF. El codigo correlativo se asigna al generar la orden; el RUT nunca se envia al servidor.
 */
export default function OrderBuilder({
  property,
  executives,
  clients,
  defaultExecutiveId,
  defaultClientId,
  today,
  founder,
}: {
  property: OrderProperty;
  executives: ExecutiveOption[];
  clients: ClientOption[];
  defaultExecutiveId: string;
  defaultClientId: string | null;
  today: string;
  founder: string;
}) {
  const { notify } = useToast();
  const [pending, start] = useTransition();
  const initialClient = clients.find((c) => c.id === defaultClientId) ?? null;

  const [executiveId, setExecutiveId] = useState(defaultExecutiveId);
  const [clientId, setClientId] = useState(initialClient?.id ?? NO_CLIENT);
  const [clientName, setClientName] = useState(initialClient?.name ?? "");
  const [phone, setPhone] = useState(initialClient?.phone ?? "");
  const [email, setEmail] = useState(initialClient?.email ?? "");
  const [rut, setRut] = useState("");
  const [visitDate, setVisitDate] = useState(today);
  const [visitTime, setVisitTime] = useState("");
  const [validUntil, setValidUntil] = useState(today);
  const [meetingNote, setMeetingNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [order, setOrder] = useState<Order | null>(null);

  const executive = executives.find((e) => e.id === executiveId);
  const locked = order !== null;
  const rutText = formatRut(rut);
  const rutError =
    rut && !isValidRut(rut) ? "RUT no válido: revisa el dígito verificador" : undefined;

  /** Quita el error de un campo en cuanto lo que se escribe pasa su validación. */
  function clearError(...keys: string[]) {
    setErrors((prev) => {
      if (!keys.some((k) => k in prev)) return prev;
      const next = { ...prev };
      for (const k of keys) delete next[k];
      return next;
    });
  }

  function pickClient(id: string) {
    setClientId(id);
    const c = clients.find((x) => x.id === id);
    if (c) {
      setClientName(c.name);
      setPhone(c.phone ?? "");
      setEmail(c.email ?? "");
      clearError("clientName", "clientPhone", "clientEmail");
    }
  }

  /** Nombres de campo para el aviso: dice cuáles hay que completar o corregir. */
  const FIELD_LABEL: Record<string, string> = {
    clientName: "Nombre completo",
    rut: "RUT",
    executiveId: "Ejecutivo",
    clientPhone: "Teléfono",
    clientEmail: "Correo",
    visitDate: "Fecha de la visita",
    visitTime: "Hora",
    validUntil: "Vence el",
    meetingNote: "Lugar de encuentro",
  };
  const fieldsMessage = (errs: Record<string, string>) => {
    const names = [...new Set(Object.keys(errs).map((k) => FIELD_LABEL[k] ?? k))];
    return `Revisa estos campos: ${names.join(", ")}.`;
  };

  function generate() {
    const next: Record<string, string> = {};
    if (clientName.trim().length < 2) next.clientName = "Escribe el nombre del cliente";
    if (!isValidRut(rut)) next.rut = "Ingresa un RUT válido";
    if (!executiveId) next.executiveId = "Elige el ejecutivo";
    setErrors(next);
    if (Object.keys(next).length) {
      notify({ tone: "error", message: fieldsMessage(next) });
      return;
    }
    start(async () => {
      const res = await createVisitOrderAction({
        propertyId: property.id,
        executiveId,
        clientId: clientId || null,
        clientName,
        clientPhone: phone,
        clientEmail: email,
        visitDate,
        visitTime: visitTime || null,
        validUntil,
        meetingNote,
      });
      if (res.ok) {
        setOrder({ id: res.id, code: res.code });
        notify({ tone: "success", message: `Orden ${res.code} generada.` });
      } else {
        const errs = res.fieldErrors ?? {};
        setErrors(errs);
        notify({
          tone: "error",
          message: Object.keys(errs).length ? fieldsMessage(errs) : res.message,
        });
      }
    });
  }

  /** Abre el dialogo de impresion; el nombre del documento sugiere el del PDF ("Orden de visita CODIGO"). */
  function print() {
    if (!order) return;
    const previous = document.title;
    document.title = `Orden de visita ${order.code}`;
    const restore = () => {
      document.title = previous;
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
  }

  const meeting = [
    meetingNote.trim() ? meetingNote.trim() : null,
    visitTime ? `a las ${visitTime} Hrs.` : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-6 print:hidden">
        <Group
          title="Visitante"
          icon={LuUserRound}
          tone="blue"
          description="Elige a un cliente de tu cartera o escribe los datos de quien visita."
        >
          <Grid>
            <Field id="client" label="Cliente registrado" hint="Opcional: completa los datos solo.">
              <Listbox
                id="client"
                variant="field"
                label="Cliente registrado"
                value={clientId}
                onChange={pickClient}
                placeholder="Sin cliente registrado"
                options={[
                  { value: NO_CLIENT, label: "Sin cliente registrado" },
                  ...clients.map((c) => ({ value: c.id, label: c.name })),
                ]}
                className="w-full"
              />
            </Field>
            <Field id="executive" label="Ejecutivo" error={errors.executiveId}>
              <Listbox
                id="executive"
                variant="field"
                label="Ejecutivo"
                value={executiveId}
                onChange={(v) => {
                  setExecutiveId(v);
                  if (v) clearError("executiveId");
                }}
                invalid={Boolean(errors.executiveId)}
                options={executives.map((e) => ({ value: e.id, label: e.name }))}
                className="w-full"
              />
            </Field>
            <Field id="clientName" label="Nombre completo" error={errors.clientName}>
              <input
                id="clientName"
                value={clientName}
                disabled={locked}
                maxLength={160}
                autoComplete="off"
                onChange={(e) => {
                  setClientName(e.target.value);
                  if (e.target.value.trim().length >= 2) clearError("clientName");
                }}
                aria-invalid={Boolean(errors.clientName)}
                className={inputClass}
              />
            </Field>
            <Field
              id="rut"
              label="RUT"
              error={errors.rut ?? rutError}
              hint="No se guarda: solo aparece en el documento."
            >
              <input
                id="rut"
                value={rutText}
                inputMode="text"
                autoComplete="off"
                maxLength={12}
                placeholder="12.345.678-9"
                onChange={(e) => {
                  const next = formatRut(e.target.value);
                  setRut(next);
                  if (isValidRut(next)) clearError("rut");
                }}
                aria-invalid={Boolean(errors.rut ?? rutError)}
                className={inputClass}
              />
            </Field>
            <Field id="phone" label="Teléfono" error={errors.clientPhone}>
              <input
                id="phone"
                type="tel"
                value={phone}
                disabled={locked}
                maxLength={40}
                autoComplete="off"
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearError("clientPhone");
                }}
                className={inputClass}
              />
            </Field>
            <Field id="email" label="Correo" error={errors.clientEmail}>
              <input
                id="email"
                type="email"
                value={email}
                disabled={locked}
                maxLength={254}
                autoComplete="off"
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearError("clientEmail");
                }}
                className={inputClass}
              />
            </Field>
          </Grid>
        </Group>

        <Group
          title="Visita"
          icon={LuMapPin}
          tone="orange"
          description="Cuándo y dónde se encuentran, y hasta cuándo vale la orden."
        >
          <Grid cols={3}>
            <Field id="visitDate" label="Fecha de la visita" error={errors.visitDate}>
              <input
                id="visitDate"
                type="date"
                value={visitDate}
                disabled={locked}
                onChange={(e) => {
                  setVisitDate(e.target.value);
                  if (validUntil < e.target.value) setValidUntil(e.target.value);
                  clearError("visitDate", "validUntil");
                }}
                className={inputClass}
              />
            </Field>
            <Field id="visitTime" label="Hora" error={errors.visitTime}>
              <input
                id="visitTime"
                type="time"
                value={visitTime}
                disabled={locked}
                onChange={(e) => {
                  setVisitTime(e.target.value);
                  clearError("visitTime");
                }}
                className={inputClass}
              />
            </Field>
            <Field id="validUntil" label="Vence el" error={errors.validUntil}>
              <input
                id="validUntil"
                type="date"
                value={validUntil}
                min={visitDate}
                disabled={locked}
                onChange={(e) => {
                  setValidUntil(e.target.value);
                  clearError("validUntil");
                }}
                className={inputClass}
              />
            </Field>
          </Grid>
          <Field
            id="meetingNote"
            label="Lugar de encuentro"
            error={errors.meetingNote}
            hint="Ej: en la Recepción del Edificio"
          >
            <input
              id="meetingNote"
              value={meetingNote}
              disabled={locked}
              maxLength={300}
              placeholder="Ej: en la recepción del edificio"
              onChange={(e) => {
                setMeetingNote(e.target.value);
                clearError("meetingNote");
              }}
              className={inputClass}
            />
          </Field>
        </Group>

        <div className="flex flex-wrap items-center gap-3">
          {order ? (
            <>
              <button
                type="button"
                onClick={print}
                className="bg-brand-blue-text hover:bg-accent inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-sm font-medium text-white shadow-md transition-[filter]"
              >
                <LuPrinter aria-hidden="true" className="size-4" />
                Imprimir
              </button>
              <button
                type="button"
                onClick={print}
                className="border-line text-ink hover:bg-surface-2 inline-flex min-h-11 items-center gap-2 rounded-full border bg-white px-6 text-sm font-medium transition-colors"
              >
                <LuDownload aria-hidden="true" className="size-4" />
                Descargar PDF
              </button>
              <button
                type="button"
                onClick={() => setOrder(null)}
                className="text-brand-blue-text inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium hover:underline"
              >
                <LuFilePlus2 aria-hidden="true" className="size-4" />
                Nueva orden
              </button>
              <p className="text-muted text-sm">
                Orden <strong className="text-ink">{order.code}</strong> registrada. En el diálogo
                de impresión elige “Guardar como PDF” para descargarla.
              </p>
            </>
          ) : (
            <button
              type="button"
              onClick={generate}
              disabled={pending}
              className="bg-brand-blue-text hover:bg-accent inline-flex min-h-11 items-center gap-2 rounded-full px-6 text-sm font-medium text-white shadow-md transition-[filter] disabled:opacity-60"
            >
              <LuSignature aria-hidden="true" className="size-4" />
              {pending ? "Generando..." : "Generar orden"}
            </button>
          )}
        </div>
      </div>

      {/* Documento: en pantalla es una vista previa; al imprimir es lo unico que sale. */}
      <article
        aria-label="Orden de visita"
        className="border-line shadow-card mx-auto flex w-full max-w-[210mm] flex-col gap-6 rounded-3xl border bg-white p-6 text-[13px] leading-relaxed sm:p-10 print:max-w-none print:gap-5 print:rounded-none print:border-0 print:p-0 print:shadow-none"
      >
        <header className="border-line flex items-center justify-between gap-6 border-b pb-5">
          <BrandLogo />
          <div className="text-right">
            <p className="text-muted text-[10px] font-semibold tracking-[0.2em] uppercase">
              Código de orden
            </p>
            <p className="text-ink font-mono text-xl font-bold tracking-wider tabular-nums">
              {order ? order.code : "Se asigna al generar"}
            </p>
          </div>
        </header>

        <section className="text-left print:break-inside-avoid">
          <h2 className="font-display text-ink text-2xl leading-tight font-semibold">
            Orden de visita
          </h2>
          <p className="text-muted text-xs">
            Emitida el {longDate(today)} · Vence el {longDate(validUntil) || "—"}
          </p>
        </section>

        <p className="text-ink">
          Agradeceré a Ud. dar facilidades para visitar las siguientes propiedades a:
        </p>

        <dl className="grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2 print:grid-cols-2">
          <Row label="Nombre" value={clientName} />
          <Row label="RUT" value={rutText} />
          <Row label="Teléfono" value={phone} />
          <Row label="Email" value={email} />
        </dl>

        <section className="border-line flex gap-4 rounded-2xl border p-4 print:break-inside-avoid">
          <div className="border-line bg-surface-2 grid h-28 w-36 shrink-0 place-items-center overflow-hidden rounded-xl border sm:h-32 sm:w-44">
            {property.coverKey ? (
              <PropertyImage
                prefix={property.coverKey}
                variant="thumb"
                alt={property.title}
                width={property.coverWidth ?? 480}
                height={property.coverHeight ?? 480}
                priority
                className="size-full object-cover"
              />
            ) : (
              <LuBuilding2 aria-hidden="true" className="text-muted size-8" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-ink text-sm font-bold">
              {property.typeLabel} ubicado en {property.address || "dirección por confirmar"}
              {property.commune ? `, ${property.commune}` : ""}.
            </h3>
            <p className="text-muted mt-0.5 text-xs">
              {property.operationLabel} · {property.priceLabel}
            </p>
            <p className="text-ink mt-2">
              Visita: {longDate(visitDate) || "—"}
              {meeting ? `. (${executive?.name ?? "El agente"} te espera ${meeting})` : "."}
            </p>
          </div>
        </section>

        <p className="text-ink/90 text-justify text-[12px] leading-[1.55]">
          De interesarme en una de estas propiedades, me obligo a encargar a {founder} (Corredora de
          Propiedades), en adelante la corredora, hacer los trámites pertinentes ante el propietario
          para adquirirla o arrendarla. Declaro que esta oficina es la primera en ofrecérmela y
          cualquier gestión la realizaré por su intermedio, obligándome a pagar una comisión del 2%
          + IVA o Impuesto al adquirirla y/o una comisión de 15 días de 1 mes de renta, más el
          impuesto, cancelándose ésta al firmarse la escritura de Compraventa o Contrato de
          Arriendo. Le pagaré a esta Corredora el doble de la comisión correspondiente, cómo pena,
          si directa o indirectamente, procediere a la adquisición o arrendamiento prescindiendo en
          cualquier forma de la mediación de esta oficina; y/o si se compra o arrienda alguna de las
          propiedades aquí ofrecidas por un tercero, a quien le proporcione información o el uso de
          esta orden que es personal e intransferible. Declaro, bajo juramento, que solicito recibo
          esta orden para mí, mi cónyuge o para la persona a quien señalo en el encabezamiento de
          esta orden y contar con su autorización y encargo. {founder} actúa solo como intermediaria
          y no verifica los antecedentes (jurídicos, técnicos, metrajes, etc.) de las propiedades,
          por lo que se recomienda a los interesados los haga estudiar por profesionales de su
          confianza. Cualquier dificultad que pueda surgir entre el interesado y la Corredora con
          motivo de esta orden de visita, será resuelta por el árbitro don {ARBITRATOR}, quien
          actuará como arbitrador y amigable componedor en única instancia y contra cuyo fallo no
          procederá recurso alguno.
        </p>

        <footer className="mt-6 grid grid-cols-2 gap-10 pt-10 print:break-inside-avoid">
          <Signature name={executive?.name ?? ""} role="Agente Inmobiliario" />
          <Signature name={clientName} role="Recibí copia" />
        </footer>
      </article>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-line flex items-baseline gap-2 border-b py-1.5">
      <dt className="text-muted w-20 shrink-0 text-xs">{label}</dt>
      <dd className="text-ink min-w-0 font-medium break-words">{value || "—"}</dd>
    </div>
  );
}

function Signature({ name, role }: { name: string; role: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5 text-center">
      <span className="border-ink/60 mb-2 h-px w-full border-t" />
      <span className="text-ink font-medium">{name || " "}</span>
      <span className="text-muted text-xs">{role}</span>
    </div>
  );
}
