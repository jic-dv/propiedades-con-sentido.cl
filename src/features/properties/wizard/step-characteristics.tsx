"use client";

import { LuPlus, LuX } from "react-icons/lu";
import { LAND_TYPES } from "../constants";
import { FEATURE_GROUPS, type FeatureKey } from "../features";
import {
  BEDROOM_OPTIONS,
  COUNT_OPTIONS,
  FLOOR_COUNT_OPTIONS,
  HEATING_TYPES,
  HOUSE_TYPES,
  KITCHEN_TYPES,
  ORIENTATIONS,
  PARKING_COVERAGE,
  SECURITY_TYPES,
} from "../options";
import type { PropertyPayload } from "../payload";
import Switch from "@/shared/components/ui/switch";
import { inputClass } from "@/shared/components/ui/input-class";
import { Grid, Group, IntField, NumField, SelectField, TextField } from "./ui";
import { errorOf, type StepProps } from "./types";

const toInt = (v: string | null) => (v === null ? null : Number(v));
const str = (n: number | null) => (n === null ? null : String(n));

export default function StepCharacteristics({
  value: v,
  errors,
  patch,
  type,
}: StepProps<"characteristics"> & { type: PropertyPayload["main"]["type"] }) {
  const err = (k: string) => errorOf(errors, `characteristics.${k}`);
  const land = LAND_TYPES.has(type);
  const building = type === "departamento" || type === "oficina" || type === "local_comercial";
  const toggle = <T extends string>(list: readonly T[], item: T): T[] =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

  return (
    <div className="flex flex-col gap-6">
      <Group title="Superficies y distribución">
        <Grid>
          <NumField
            id="builtArea"
            label="Superficie construida"
            suffix="m²"
            decimals={2}
            value={v.builtAreaM2}
            onChange={(builtAreaM2) => patch({ builtAreaM2 })}
            error={err("builtAreaM2")}
          />
          <NumField
            id="landArea"
            label="Superficie de terreno"
            suffix="m²"
            decimals={2}
            value={v.landAreaM2}
            onChange={(landAreaM2) => patch({ landAreaM2 })}
            error={err("landAreaM2")}
          />
        </Grid>
        {!land ? (
          <Grid cols={3}>
            <SelectField
              id="bedrooms"
              label="Dormitorios"
              value={str(v.bedrooms)}
              options={BEDROOM_OPTIONS}
              onChange={(n) => patch({ bedrooms: toInt(n) })}
              error={err("bedrooms")}
            />
            <SelectField
              id="bathrooms"
              label="Baños"
              value={str(v.bathrooms)}
              options={COUNT_OPTIONS}
              onChange={(n) => patch({ bathrooms: toInt(n) })}
              error={err("bathrooms")}
            />
            <SelectField
              id="floors"
              label="Número de pisos"
              value={str(v.floors)}
              options={FLOOR_COUNT_OPTIONS}
              onChange={(n) => patch({ floors: toInt(n) })}
              error={err("floors")}
            />
            <SelectField
              id="parking"
              label="Estacionamientos"
              value={str(v.parkingSpots)}
              options={COUNT_OPTIONS}
              onChange={(n) => patch({ parkingSpots: toInt(n) })}
              error={err("parkingSpots")}
            />
            <SelectField
              id="parkingCoverage"
              label="Cobertura del estacionamiento"
              value={v.parkingCoverage}
              options={PARKING_COVERAGE}
              onChange={(c) => patch({ parkingCoverage: c as typeof v.parkingCoverage })}
              error={err("parkingCoverage")}
            />
            <SelectField
              id="storage"
              label="Bodegas"
              value={str(v.storageUnits)}
              options={COUNT_OPTIONS}
              onChange={(n) => patch({ storageUnits: toInt(n) })}
              error={err("storageUnits")}
            />
          </Grid>
        ) : null}
        {building ? (
          <Grid>
            <IntField
              id="floorNumber"
              label="Piso de la unidad"
              value={v.floorNumber}
              onChange={(floorNumber) => patch({ floorNumber })}
              error={err("floorNumber")}
            />
            <IntField
              id="unitsPerFloor"
              label="Departamentos por piso"
              value={v.unitsPerFloor}
              onChange={(unitsPerFloor) => patch({ unitsPerFloor })}
              error={err("unitsPerFloor")}
            />
          </Grid>
        ) : null}
      </Group>

      <Group title="Detalles de la propiedad">
        <Grid cols={3}>
          <SelectField
            id="orientation"
            label="Orientación"
            value={v.orientation}
            options={ORIENTATIONS}
            onChange={(o) => patch({ orientation: o as typeof v.orientation })}
            error={err("orientation")}
          />
          {!land ? (
            <SelectField
              id="kitchen"
              label="Tipo de cocina"
              value={v.kitchenType}
              options={KITCHEN_TYPES}
              onChange={(k) => patch({ kitchenType: k as typeof v.kitchenType })}
              error={err("kitchenType")}
            />
          ) : null}
          {!land ? (
            <SelectField
              id="heating"
              label="Tipo de calefacción"
              value={v.heatingType}
              options={HEATING_TYPES}
              onChange={(h) => patch({ heatingType: h as typeof v.heatingType })}
              error={err("heatingType")}
            />
          ) : null}
          {type === "casa" ? (
            <SelectField
              id="houseType"
              label="Tipo de casa"
              value={v.houseType}
              options={HOUSE_TYPES}
              onChange={(h) => patch({ houseType: h as typeof v.houseType })}
              error={err("houseType")}
            />
          ) : null}
          <IntField
            id="yearBuilt"
            label="Año de construcción"
            placeholder="Ej. 2018"
            value={v.yearBuilt}
            onChange={(yearBuilt) => patch({ yearBuilt })}
            error={err("yearBuilt")}
          />
          <NumField
            id="commonExpenses"
            label="Gastos comunes"
            suffix="CLP"
            value={v.commonExpensesClp}
            onChange={(commonExpensesClp) => patch({ commonExpensesClp })}
            error={err("commonExpensesClp")}
            hint="Mensual, en pesos."
          />
          <TextField
            id="roll"
            label="Rol de avalúo"
            value={v.cadastralRoll}
            maxLength={40}
            placeholder="Ej. 1234-56"
            onChange={(cadastralRoll) => patch({ cadastralRoll })}
            error={err("cadastralRoll")}
          />
        </Grid>
        {!land ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="text-ink mb-1 text-sm font-medium">Tipo de seguridad</legend>
            <div className="flex flex-wrap gap-2">
              {SECURITY_TYPES.map((o) => {
                const on = v.securityTypes.includes(o.value);
                return (
                  <button
                    key={o.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => patch({ securityTypes: toggle(v.securityTypes, o.value) })}
                    className={`min-h-10 rounded-full border px-4 text-sm font-medium transition-colors duration-200 ${
                      on
                        ? "border-accent bg-accent text-white"
                        : "border-line text-ink hover:border-brand-blue/40 bg-white"
                    }`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : null}
      </Group>

      <Group
        title="Amenidades"
        description="Activa lo que tiene la propiedad. Aparecen en la ficha y sirven de filtros."
      >
        <div className="flex flex-col gap-6">
          {FEATURE_GROUPS.map((g) => (
            <fieldset key={g.label} className="flex flex-col gap-3">
              <legend className="text-muted mb-2 text-xs font-semibold tracking-wider uppercase">
                {g.label}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {g.items.map(([key, label]) => (
                  <Switch
                    key={key}
                    label={label}
                    checked={v.amenities.includes(key as FeatureKey)}
                    onChange={() => patch({ amenities: toggle(v.amenities, key as FeatureKey) })}
                  />
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </Group>

      <Group
        title="Otros datos"
        description="Cualquier dato extra que quieras mostrar en la ficha."
      >
        <div className="flex flex-col gap-3">
          {v.extras.map((x, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
              <input
                aria-label={`Nombre del dato ${i + 1}`}
                value={x.label}
                maxLength={60}
                placeholder="Nombre"
                onChange={(e) =>
                  patch({
                    extras: v.extras.map((y, j) => (j === i ? { ...y, label: e.target.value } : y)),
                  })
                }
                className={inputClass}
              />
              <input
                aria-label={`Valor del dato ${i + 1}`}
                value={x.value}
                maxLength={200}
                placeholder="Valor"
                onChange={(e) =>
                  patch({
                    extras: v.extras.map((y, j) => (j === i ? { ...y, value: e.target.value } : y)),
                  })
                }
                className={inputClass}
              />
              <button
                type="button"
                aria-label={`Quitar dato ${i + 1}`}
                onClick={() => patch({ extras: v.extras.filter((_, j) => j !== i) })}
                className="text-muted hover:bg-surface-2 hover:text-danger grid size-11 place-items-center rounded-full transition-colors"
              >
                <LuX aria-hidden="true" className="size-4" />
              </button>
            </div>
          ))}
          {err("extras") ? <p className="text-danger text-xs">{err("extras")}</p> : null}
          <div>
            <button
              type="button"
              disabled={v.extras.length >= 40}
              onClick={() => patch({ extras: [...v.extras, { label: "", value: "" }] })}
              className="border-line text-ink hover:bg-surface-2 inline-flex min-h-10 items-center gap-2 rounded-full border bg-white px-4 text-sm font-medium transition-colors disabled:opacity-60"
            >
              <LuPlus aria-hidden="true" className="size-4" />
              Agregar dato
            </button>
          </div>
        </div>
      </Group>
    </div>
  );
}
