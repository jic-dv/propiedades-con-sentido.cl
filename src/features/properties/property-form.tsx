"use client";

import { useActionState } from "react";
import Field from "@/features/auth/components/field";
import FormMessage from "@/features/auth/components/form-message";
import SubmitButton from "@/features/auth/components/submit-button";
import type { FormState } from "@/shared/types/form-state";
import {
  OPERATION_LABEL,
  STATUS_LABEL,
  TYPE_LABEL,
  currencies,
  operations,
  propertyStatuses,
  propertyTypes,
} from "./constants";
import { FEATURE_GROUPS } from "./features";

export type CommuneOption = { id: number; name: string; region: string };

const initial: FormState = { ok: false };
const selectClass = "border-muted min-h-11 rounded-lg border bg-white px-3 text-base";

function Select({
  name,
  label,
  defaultValue,
  errors,
  children,
}: {
  name: string;
  label: string;
  defaultValue: string;
  errors?: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        aria-invalid={errors?.length ? true : undefined}
        aria-describedby={errors?.length ? `${name}-error` : undefined}
        className={selectClass}
      >
        {children}
      </select>
      {errors?.length ? (
        <p id={`${name}-error`} className="text-danger text-sm">
          {errors[0]}
        </p>
      ) : null}
    </div>
  );
}

export default function PropertyForm({
  action,
  values,
  communes,
  canPublish,
  propertyId,
  submitLabel,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  values: Record<string, string>;
  communes: CommuneOption[];
  canPublish: boolean;
  propertyId?: string;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, initial);
  const v = (key: string) => state.values?.[key] ?? values[key] ?? "";
  const err = (key: string) => state.fieldErrors?.[key];
  const regions = [...new Set(communes.map((c) => c.region))];
  const selectedFeatures = new Set(v("features").split(","));

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <FormMessage ok={state.ok} message={state.message} />
      {propertyId ? <input type="hidden" name="id" value={propertyId} /> : null}

      <Field
        name="title"
        label="Título"
        required
        maxLength={140}
        defaultValue={v("title")}
        errors={err("title")}
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="description" className="text-sm font-medium">
          Descripción
        </label>
        <textarea
          id="description"
          name="description"
          rows={6}
          maxLength={10000}
          defaultValue={v("description")}
          aria-invalid={err("description") ? true : undefined}
          className="border-muted rounded-lg border bg-white p-3 text-base"
        />
        {err("description") ? (
          <p className="text-danger text-sm">{err("description")?.[0]}</p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Select
          name="operation"
          label="Operación"
          defaultValue={v("operation") || "venta"}
          errors={err("operation")}
        >
          {operations.map((o) => (
            <option key={o} value={o}>
              {OPERATION_LABEL[o]}
            </option>
          ))}
        </Select>
        <Select name="type" label="Tipo" defaultValue={v("type") || "casa"} errors={err("type")}>
          {propertyTypes.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABEL[t]}
            </option>
          ))}
        </Select>
        <Select
          name="status"
          label="Estado"
          defaultValue={v("status") || "borrador"}
          errors={err("status")}
        >
          {propertyStatuses.map((s) => (
            <option
              key={s}
              value={s}
              disabled={s === "publicada" && !canPublish && v("status") !== "publicada"}
            >
              {STATUS_LABEL[s]}
              {s === "publicada" && !canPublish ? " (sin permiso)" : ""}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Select
          name="currency"
          label="Moneda"
          defaultValue={v("currency") || "CLP"}
          errors={err("currency")}
        >
          {currencies.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Field
          name="price"
          label="Precio"
          inputMode="decimal"
          required
          defaultValue={v("price")}
          errors={err("price")}
        />
        <Field
          name="common_expenses_clp"
          label="Gastos comunes (CLP)"
          inputMode="numeric"
          defaultValue={v("common_expenses_clp")}
          errors={err("common_expenses_clp")}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field
          name="bedrooms"
          label="Dormitorios"
          inputMode="numeric"
          defaultValue={v("bedrooms")}
          errors={err("bedrooms")}
        />
        <Field
          name="bathrooms"
          label="Baños"
          inputMode="numeric"
          defaultValue={v("bathrooms")}
          errors={err("bathrooms")}
        />
        <Field
          name="parking_spots"
          label="Estacionamientos"
          inputMode="numeric"
          defaultValue={v("parking_spots")}
          errors={err("parking_spots")}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          name="built_area_m2"
          label="Superficie construida (m²)"
          inputMode="decimal"
          defaultValue={v("built_area_m2")}
          errors={err("built_area_m2")}
        />
        <Field
          name="land_area_m2"
          label="Superficie de terreno (m²)"
          inputMode="decimal"
          defaultValue={v("land_area_m2")}
          errors={err("land_area_m2")}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field
          name="storage_units"
          label="Bodegas"
          inputMode="numeric"
          defaultValue={v("storage_units")}
          errors={err("storage_units")}
        />
        <Field
          name="floors"
          label="Número de pisos"
          inputMode="numeric"
          defaultValue={v("floors")}
          errors={err("floors")}
        />
        <Field
          name="year_built"
          label="Año de construcción"
          inputMode="numeric"
          defaultValue={v("year_built")}
          errors={err("year_built")}
        />
        <Field
          name="orientation"
          label="Orientación"
          maxLength={40}
          defaultValue={v("orientation")}
          errors={err("orientation")}
        />
        <Field
          name="cadastral_roll"
          label="Rol"
          maxLength={40}
          defaultValue={v("cadastral_roll")}
          errors={err("cadastral_roll")}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          name="commune_id"
          label="Comuna"
          defaultValue={v("commune_id")}
          errors={err("commune_id")}
        >
          <option value="">Sin definir</option>
          {regions.map((region) => (
            <optgroup key={region} label={region}>
              {communes
                .filter((c) => c.region === region)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </optgroup>
          ))}
        </Select>
        <Field
          name="address"
          label="Dirección"
          maxLength={200}
          defaultValue={v("address")}
          errors={err("address")}
        />
        <Field
          name="latitude"
          label="Latitud (mapa)"
          inputMode="decimal"
          hint="Ejemplo: -42.4686. Con latitud y longitud, la ficha muestra el mapa."
          defaultValue={v("latitude")}
          errors={err("latitude")}
        />
        <Field
          name="longitude"
          label="Longitud (mapa)"
          inputMode="decimal"
          defaultValue={v("longitude")}
          errors={err("longitude")}
        />
      </div>

      <fieldset className="border-line flex flex-col gap-4 rounded-xl border p-4">
        <legend className="px-1 text-sm font-medium">Características</legend>
        <p className="text-muted -mt-2 text-sm">
          Se muestran en la ficha y sirven como filtros en la web.
        </p>
        {FEATURE_GROUPS.map((group) => (
          <div key={group.label} className="flex flex-col gap-2">
            <p className="text-sm font-medium">{group.label}</p>
            <div className="grid gap-x-4 gap-y-1 sm:grid-cols-3">
              {group.items.map(([key, label]) => (
                <label key={key} className="flex min-h-9 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="features"
                    value={key}
                    defaultChecked={selectedFeatures.has(key)}
                    className="size-4"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        ))}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="attributes" className="text-sm font-medium">
          Datos adicionales
        </label>
        <p id="attributes-hint" className="text-muted text-sm">
          Uno por línea con el formato <span className="font-mono">Etiqueta: valor</span>. Por
          ejemplo: <span className="font-mono">Frente de playa: 250 metros</span>.
        </p>
        <textarea
          id="attributes"
          name="attributes"
          rows={5}
          defaultValue={v("attributes")}
          aria-invalid={err("attributes") ? true : undefined}
          aria-describedby={
            err("attributes") ? "attributes-hint attributes-error" : "attributes-hint"
          }
          className="border-muted rounded-lg border bg-white p-3 text-base"
        />
        {err("attributes") ? (
          <p id="attributes-error" className="text-danger text-sm">
            {err("attributes")?.[0]}
          </p>
        ) : null}
      </div>

      <div>
        <SubmitButton pendingLabel="Guardando...">{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
