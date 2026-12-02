"use client";

import { LuInfo, LuMegaphone, LuStickyNote, LuUserRound } from "react-icons/lu";
import { OPERATION_LABEL, TYPE_LABEL, currencies, operations, propertyTypes } from "../constants";
import Switch from "@/shared/components/ui/switch";
import { inputClass } from "@/shared/components/ui/input-class";
import { Field, Grid, Group, NumField, SelectField, TextAreaField } from "./ui";
import { errorOf, type Catalogs, type StepProps } from "./types";

export default function StepMain({
  value: v,
  errors,
  patch,
  customers,
}: StepProps<"main"> & { customers: Catalogs["customers"] }) {
  const err = (k: string) => errorOf(errors, `main.${k}`);
  const uf = v.currency === "UF";
  return (
    <div className="flex flex-col gap-6">
      <Group
        title="Cliente y operación"
        icon={LuUserRound}
        tone="blue"
        description="Vincula la propiedad con su dueño y define qué se hará con ella."
      >
        <SelectField
          id="customer"
          label="Cliente"
          value={v.customerId}
          placeholder="Sin cliente vinculado"
          options={customers.map((c) => ({
            value: c.id,
            label: c.email ? `${c.name} · ${c.email}` : c.name,
          }))}
          onChange={(customerId) => patch({ customerId })}
          error={err("customerId")}
          hint={customers.length === 0 ? "Aún no tienes clientes registrados." : undefined}
        />
        <Grid cols={3}>
          <SelectField
            id="operation"
            label="Tipo de operación"
            required
            value={v.operation}
            options={operations.map((o) => ({ value: o, label: OPERATION_LABEL[o] }))}
            onChange={(o) => o && patch({ operation: o as typeof v.operation })}
            error={err("operation")}
          />
          <SelectField
            id="type"
            label="Tipo de inmueble"
            required
            value={v.type}
            options={propertyTypes.map((t) => ({ value: t, label: TYPE_LABEL[t] }))}
            onChange={(t) => t && patch({ type: t as typeof v.type })}
            error={err("type")}
          />
          <SelectField
            id="currency"
            label="Moneda"
            required
            value={v.currency === "USD" ? "USD" : v.currency}
            options={[
              ...currencies.map((c) => ({ value: c, label: c === "CLP" ? "Pesos (CLP)" : "UF" })),
              ...(v.currency === "USD" ? [{ value: "USD", label: "Dólares (USD)" }] : []),
            ]}
            onChange={(c) => c && patch({ currency: c as typeof v.currency })}
            error={err("currency")}
          />
        </Grid>
        <NumField
          id="price"
          label="Precio"
          value={v.price > 0 ? v.price : null}
          decimals={uf ? 2 : 0}
          suffix={v.currency}
          placeholder={uf ? "Ej. 2.500,5" : "Ej. 150.000.000"}
          onChange={(n) => patch({ price: n ?? 0 })}
          error={err("price")}
          hint={uf ? "En UF puedes usar hasta 2 decimales." : "En pesos va sin decimales."}
        />
        {v.operation === "arriendo_temporal" ? (
          <Grid>
            <Field
              id="availableFrom"
              label="Disponible desde"
              error={err("availableFrom")}
              hint="Periodo en que se ofrece el arriendo temporal."
            >
              <input
                id="availableFrom"
                type="date"
                value={v.availableFrom ?? ""}
                onChange={(e) => patch({ availableFrom: e.target.value || null })}
                className={inputClass}
              />
            </Field>
            <Field id="availableTo" label="Disponible hasta" error={err("availableTo")}>
              <input
                id="availableTo"
                type="date"
                value={v.availableTo ?? ""}
                min={v.availableFrom ?? undefined}
                onChange={(e) => patch({ availableTo: e.target.value || null })}
                className={inputClass}
              />
            </Field>
          </Grid>
        ) : null}
      </Group>

      <Group
        title="Publicación"
        icon={LuMegaphone}
        tone="orange"
        description="Lo que verán las personas en la ficha de la propiedad."
      >
        <Field id="title" label="Título" error={err("title")}>
          <input
            id="title"
            type="text"
            value={v.title}
            maxLength={140}
            placeholder="Ej. Hermosa casa en Las Condes"
            aria-invalid={err("title") ? true : undefined}
            onChange={(e) => patch({ title: e.target.value })}
            className={inputClass}
          />
        </Field>
        <TextAreaField
          id="description"
          label="Descripción"
          value={v.description}
          maxLength={10000}
          onChange={(description) => patch({ description })}
          error={err("description")}
          hint="Separa los párrafos con una línea en blanco."
        />
        <Switch
          label="Propiedad destacada"
          description="Aparece primero en la web."
          checked={v.highlighted}
          onChange={(highlighted) => patch({ highlighted })}
        />
      </Group>

      <Group title="Notas internas" icon={LuStickyNote} tone="pink">
        <TextAreaField
          id="observations"
          label="Observaciones"
          rows={3}
          value={v.observations ?? ""}
          maxLength={2000}
          onChange={(o) => patch({ observations: o === "" ? null : o })}
          error={err("observations")}
          hint="Solo las ve tu equipo. No se publican."
        />
        <p className="text-muted flex items-start gap-2 text-xs">
          <LuInfo aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          Las imágenes se suben después de crear la propiedad.
        </p>
      </Group>
    </div>
  );
}
