"use client";

import {
  LuBadgeDollarSign,
  LuLandmark,
  LuFlag,
  LuInfo,
  LuMegaphone,
  LuStickyNote,
  LuUserRound,
} from "react-icons/lu";
import { OPERATION_LABEL, TYPE_LABEL, currencies, operations, propertyTypes } from "../constants";
import { ACQUISITION_TYPES } from "../options";
import Switch from "@/shared/components/ui/switch";
import { inputClass } from "@/shared/components/ui/input-class";
import type { PropertyPayload } from "../payload";
import StatusPicker from "./status-picker";
import {
  Field,
  Grid,
  Group,
  IntField,
  NumField,
  PercentField,
  SelectField,
  TextAreaField,
  TextField,
} from "./ui";
import { errorOf, type Catalogs, type StepProps } from "./types";

const CURRENCY_OPTIONS = currencies.map((c) => ({
  value: c,
  label: c === "CLP" ? "Pesos (CLP)" : "UF",
}));

export default function StepMain({
  value: v,
  errors,
  patch,
  customers,
  status,
  canPublish,
  onStatus,
}: StepProps<"main"> & {
  customers: Catalogs["customers"];
  status: PropertyPayload["status"];
  canPublish: boolean;
  onStatus: (s: PropertyPayload["status"]) => void;
}) {
  const err = (k: string) => errorOf(errors, `main.${k}`);
  const uf = v.currency === "UF";
  const expensesUf = v.commonExpensesCurrency === "UF";
  return (
    <div className="flex flex-col gap-6">
      <Group
        title="Estado de la propiedad"
        icon={LuFlag}
        tone="green"
        description="Por defecto queda activa y visible en la web."
      >
        <StatusPicker status={status} canPublish={canPublish} onStatus={onStatus} />
      </Group>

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
        <Grid>
          <SelectField
            id="operation"
            label="Tipo de operación"
            required
            value={v.operation}
            options={operations.map((o) => ({ value: o, label: OPERATION_LABEL[o] }))}
            onChange={(o) => {
              if (!o || o === v.operation) return;
              // Cada operacion tiene sus propios datos: al cambiarla se vacian los de la anterior.
              patch({
                operation: o as typeof v.operation,
                adminFeePct: null,
                availableFrom: null,
                availableTo: null,
              });
            }}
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
        </Grid>
        {v.operation === "arriendo_administracion" ? (
          <Grid>
            <PercentField
              id="adminFeePct"
              label="Porcentaje de administración"
              value={v.adminFeePct}
              onChange={(adminFeePct) => patch({ adminFeePct })}
              error={err("adminFeePct")}
              hint="Solo números; usa punto o coma para decimales. Es interno, no se publica."
            />
          </Grid>
        ) : null}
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
        title="Precio"
        icon={LuBadgeDollarSign}
        tone="blue"
        description="Valor de la propiedad y sus gastos comunes."
      >
        <Switch
          label="Con exclusividad"
          description="Indica que ninguna otra corredora tiene esta propiedad."
          checked={v.exclusive}
          onChange={(exclusive) => patch({ exclusive })}
        />
        <Grid>
          <SelectField
            id="currency"
            label="Moneda"
            required
            value={v.currency}
            options={[
              ...CURRENCY_OPTIONS,
              ...(v.currency === "USD" ? [{ value: "USD", label: "Dólares (USD)" }] : []),
            ]}
            onChange={(c) => c && patch({ currency: c as typeof v.currency })}
            error={err("currency")}
          />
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
          <NumField
            id="commonExpenses"
            label="Gastos comunes"
            value={v.commonExpenses}
            decimals={expensesUf ? 2 : 0}
            suffix={v.commonExpensesCurrency}
            placeholder={expensesUf ? "Ej. 3,5" : "Ej. 120.000"}
            onChange={(commonExpenses) => patch({ commonExpenses })}
            error={err("commonExpenses")}
            hint="Monto mensual."
          />
          <SelectField
            id="commonExpensesCurrency"
            label="Moneda de los gastos comunes"
            required
            value={v.commonExpensesCurrency}
            options={CURRENCY_OPTIONS}
            onChange={(c) =>
              c && patch({ commonExpensesCurrency: c as typeof v.commonExpensesCurrency })
            }
            error={err("commonExpensesCurrency")}
          />
          <PercentField
            id="commissionPct"
            label="Comisión"
            value={v.commissionPct}
            onChange={(commissionPct) => patch({ commissionPct })}
            error={err("commissionPct")}
            hint="Comisión acordada con el vendedor. Es interna, no se publica."
          />
        </Grid>
      </Group>

      <Group
        title="Deudas y pagos"
        icon={LuLandmark}
        tone="green"
        description="Solo las contribuciones se publican; el resto es interno."
      >
        <Grid cols={3}>
          <NumField
            id="contributions"
            label="Contribuciones"
            value={v.contributions}
            suffix="CLP"
            placeholder="Ej. 180.000"
            onChange={(contributions) => patch({ contributions })}
            error={err("contributions")}
            hint="Monto por cuota. Se publica en la ficha."
          />
          <IntField
            id="acquisitionYear"
            label="Año de adquisición"
            placeholder="Ej. 2015"
            value={v.acquisitionYear}
            onChange={(acquisitionYear) => patch({ acquisitionYear })}
            error={err("acquisitionYear")}
          />
          <SelectField
            id="acquisitionMethod"
            label="Forma de adquisición"
            value={v.acquisitionMethod}
            options={ACQUISITION_TYPES}
            onChange={(m) => patch({ acquisitionMethod: m as typeof v.acquisitionMethod })}
            error={err("acquisitionMethod")}
          />
          <NumField
            id="bankDebt"
            label="Deuda con el banco"
            value={v.bankDebt}
            decimals={v.bankDebtCurrency === "UF" ? 2 : 0}
            suffix={v.bankDebtCurrency}
            onChange={(bankDebt) => patch({ bankDebt })}
            error={err("bankDebt")}
          />
          <SelectField
            id="bankDebtCurrency"
            label="Moneda de la deuda"
            required
            value={v.bankDebtCurrency}
            options={CURRENCY_OPTIONS}
            onChange={(c) => c && patch({ bankDebtCurrency: c as typeof v.bankDebtCurrency })}
            error={err("bankDebtCurrency")}
          />
          <TextField
            id="debtInstitution"
            label="Institución de la deuda"
            value={v.debtInstitution}
            maxLength={120}
            placeholder="Ej. Banco Estado"
            onChange={(debtInstitution) => patch({ debtInstitution })}
            error={err("debtInstitution")}
          />
        </Grid>
        <Switch
          label="Requiere aval"
          checked={v.requiresGuarantor}
          onChange={(requiresGuarantor) => patch({ requiresGuarantor })}
        />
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
        <Grid>
          <Switch
            label="Tiene letrero"
            checked={v.hasSign}
            onChange={(hasSign) => patch({ hasSign })}
          />
          <Switch
            label="Llaves en la oficina"
            checked={v.keysInOffice}
            onChange={(keysInOffice) => patch({ keysInOffice })}
          />
        </Grid>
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
