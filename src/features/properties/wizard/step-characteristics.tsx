"use client";

import {
  LuBuilding2,
  LuInfo,
  LuLayoutGrid,
  LuPlus,
  LuRuler,
  LuSparkles,
  LuX,
} from "react-icons/lu";
import { FEATURE_GROUPS, type FeatureKey } from "../features";
import type { PropertyType } from "../constants";
import {
  APARTMENT_TYPES,
  BEDROOM_OPTIONS,
  BUILDING_FLOOR_OPTIONS,
  CONDITIONS,
  COUNT_OPTIONS,
  COUNT_PLUS_OPTIONS,
  FLOOR_COUNT_OPTIONS,
  GAS_TYPES,
  HEATING_TYPES,
  HOT_WATER_TYPES,
  HOUSE_TYPES,
  KITCHEN_TYPES,
  ORIENTATIONS,
  PARKING_COVERAGE,
  SECURITY_TYPES,
  UNIT_FLOOR_OPTIONS,
  WINDOW_TYPES,
} from "../options";
import type { AreaKey } from "../payload";
import Switch from "@/shared/components/ui/switch";
import { inputClass } from "@/shared/components/ui/input-class";
import { AreaField, Grid, Group, IntField, SelectField, TextField } from "./ui";
import { errorOf, type StepProps } from "./types";

const toInt = (v: string | null) => (v === null ? null : Number(v));
const str = (n: number | null) => (n === null ? null : String(n));

/** Superficies de la ficha: clave de la unidad, campo del payload y etiqueta. */
const AREAS = [
  ["built", "builtAreaM2", "Superficie total construida"],
  ["useful", "usefulAreaM2", "Superficie útil"],
  ["land", "landAreaM2", "Superficie de terreno"],
  ["covered", "coveredAreaM2", "Superficie cubierta"],
  ["uncovered", "uncoveredAreaM2", "Superficie descubierta"],
  ["balcony", "balconyM2", "Superficie balcón"],
  ["terrace", "terraceM2", "Superficie terraza"],
  ["common", "commonAreaM2", "Superficie espacios comunes"],
] as const satisfies readonly (readonly [AreaKey, string, string])[];

export default function StepCharacteristics({
  value: v,
  errors,
  patch,
  type,
  cowork,
  onCowork,
}: StepProps<"characteristics"> & {
  /** Tipo de inmueble del paso 1: define si se pide tipo de casa o de departamento. */
  type: PropertyType;
  /** Cowork vive en los datos principales, pero se activa junto a las amenidades del edificio. */
  cowork: boolean;
  onCowork: (cowork: boolean) => void;
}) {
  const err = (k: string) => errorOf(errors, `characteristics.${k}`);
  const toggle = <T extends string>(list: readonly T[], item: T): T[] =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

  return (
    <div className="flex flex-col gap-6">
      <Group title="Distribución" icon={LuLayoutGrid} tone="blue">
        <Grid cols={3}>
          <SelectField
            id="rooms"
            label="Ambientes"
            value={str(v.rooms)}
            options={COUNT_PLUS_OPTIONS}
            onChange={(n) => patch({ rooms: toInt(n) })}
            error={err("rooms")}
          />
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
            id="serviceBathrooms"
            label="Número de baños de servicio"
            value={str(v.serviceBathrooms)}
            options={COUNT_PLUS_OPTIONS}
            onChange={(n) => patch({ serviceBathrooms: toInt(n) })}
            error={err("serviceBathrooms")}
          />
          <SelectField
            id="suites"
            label="Número de suites"
            value={str(v.suites)}
            options={COUNT_OPTIONS}
            onChange={(n) => patch({ suites: toInt(n) })}
            error={err("suites")}
          />
          <SelectField
            id="livingRooms"
            label="Número de salas de estar"
            value={str(v.livingRooms)}
            options={COUNT_OPTIONS}
            onChange={(n) => patch({ livingRooms: toInt(n) })}
            error={err("livingRooms")}
          />
          <SelectField
            id="parking"
            label="Estacionamientos"
            value={str(v.parkingSpots)}
            options={COUNT_PLUS_OPTIONS}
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
          <IntField
            id="storage"
            label="Número de bodegas"
            maxDigits={2}
            value={v.storageUnits}
            onChange={(storageUnits) => patch({ storageUnits })}
            error={err("storageUnits")}
          />
          <SelectField
            id="terraces"
            label="Terrazas"
            value={str(v.terraces)}
            options={COUNT_OPTIONS}
            onChange={(n) => patch({ terraces: toInt(n) })}
            error={err("terraces")}
          />
          <SelectField
            id="floors"
            label="Pisos de la propiedad"
            value={str(v.floors)}
            options={FLOOR_COUNT_OPTIONS}
            onChange={(n) => patch({ floors: toInt(n) })}
            error={err("floors")}
          />
        </Grid>
      </Group>

      <Group
        title="Edificio, unidad y roles"
        icon={LuBuilding2}
        tone="green"
        description="El nombre de la unidad y los roles son internos; la web muestra el rol del inmueble, sector y manzana."
      >
        <Grid cols={3}>
          <SelectField
            id="floorNumber"
            label="Piso"
            value={str(v.floorNumber)}
            options={UNIT_FLOOR_OPTIONS}
            onChange={(n) => patch({ floorNumber: toInt(n) })}
            error={err("floorNumber")}
          />
          <SelectField
            id="buildingFloors"
            label="Pisos del edificio"
            value={str(v.buildingFloors)}
            options={BUILDING_FLOOR_OPTIONS}
            onChange={(n) => patch({ buildingFloors: toInt(n) })}
            error={err("buildingFloors")}
          />
          <IntField
            id="unitsPerFloor"
            label="Departamentos por piso"
            value={v.unitsPerFloor}
            onChange={(unitsPerFloor) => patch({ unitsPerFloor })}
            error={err("unitsPerFloor")}
          />
          <TextField
            id="unitName"
            label="Nombre de la unidad"
            value={v.unitName}
            maxLength={60}
            placeholder="Ej. Depto 1204, Torre B"
            onChange={(unitName) => patch({ unitName })}
            error={err("unitName")}
          />
          <IntField
            id="yearBuilt"
            label="Año de construcción"
            placeholder="Ej. 2018"
            value={v.yearBuilt}
            onChange={(yearBuilt) => patch({ yearBuilt })}
            error={err("yearBuilt")}
          />
          <TextField
            id="sector"
            label="Sector"
            value={v.sector}
            maxLength={80}
            placeholder="Ej. Sector oriente"
            onChange={(sector) => patch({ sector })}
            error={err("sector")}
          />
          <TextField
            id="block"
            label="Manzana"
            value={v.block}
            maxLength={40}
            placeholder="Ej. Manzana C"
            onChange={(block) => patch({ block })}
            error={err("block")}
          />
          <TextField
            id="roll"
            label="Número de rol inmueble"
            value={v.cadastralRoll}
            maxLength={40}
            placeholder="Ej. 1234-56"
            onChange={(cadastralRoll) => patch({ cadastralRoll })}
            error={err("cadastralRoll")}
          />
          <TextField
            id="storageRoll"
            label="Número de rol bodega"
            value={v.storageRoll}
            maxLength={40}
            placeholder="Ej. 1234-57"
            onChange={(storageRoll) => patch({ storageRoll })}
            error={err("storageRoll")}
          />
          <TextField
            id="parkingRoll"
            label="Número de rol estacionamiento"
            value={v.parkingRoll}
            maxLength={40}
            placeholder="Ej. 1234-58"
            onChange={(parkingRoll) => patch({ parkingRoll })}
            error={err("parkingRoll")}
          />
        </Grid>
      </Group>

      <Group
        title="Dimensiones"
        icon={LuRuler}
        tone="orange"
        description="Elige m² o hectáreas en cada superficie."
      >
        <Grid>
          {AREAS.map(([key, field, label]) => (
            <AreaField
              key={key}
              id={field}
              label={label}
              valueM2={v[field]}
              unit={v.areaUnits[key] ?? "m2"}
              onChange={(m2) => patch({ [field]: m2 })}
              onUnit={(unit) => patch({ areaUnits: { ...v.areaUnits, [key]: unit } })}
              error={err(field)}
            />
          ))}
        </Grid>
      </Group>

      <Group title="Información adicional" icon={LuInfo} tone="pink">
        <Grid cols={3}>
          <SelectField
            id="condition"
            label="Condición"
            value={v.condition}
            options={CONDITIONS}
            onChange={(c) => patch({ condition: c as typeof v.condition })}
            error={err("condition")}
          />
          <SelectField
            id="orientation"
            label="Orientación"
            value={v.orientation}
            options={ORIENTATIONS}
            onChange={(o) => patch({ orientation: o as typeof v.orientation })}
            error={err("orientation")}
          />
          <SelectField
            id="kitchen"
            label="Tipo de cocina"
            value={v.kitchenType}
            options={KITCHEN_TYPES}
            onChange={(k) => patch({ kitchenType: k as typeof v.kitchenType })}
            error={err("kitchenType")}
          />
          <SelectField
            id="heating"
            label="Tipo de calefacción"
            value={v.heatingType}
            options={HEATING_TYPES}
            onChange={(h) => patch({ heatingType: h as typeof v.heatingType })}
            error={err("heatingType")}
          />
          <SelectField
            id="gas"
            label="Tipo de gas"
            value={v.gasType}
            options={GAS_TYPES}
            onChange={(g) => patch({ gasType: g as typeof v.gasType })}
            error={err("gasType")}
          />
          <SelectField
            id="hotWater"
            label="Tipo de agua caliente"
            value={v.hotWaterType}
            options={HOT_WATER_TYPES}
            onChange={(h) => patch({ hotWaterType: h as typeof v.hotWaterType })}
            error={err("hotWaterType")}
          />
          <SelectField
            id="windows"
            label="Tipo de ventanas"
            value={v.windowType}
            options={WINDOW_TYPES}
            onChange={(w) => patch({ windowType: w as typeof v.windowType })}
            error={err("windowType")}
          />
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
          {type === "departamento" ? (
            <SelectField
              id="apartmentType"
              label="Tipo de departamento"
              required
              value={v.apartmentType ?? APARTMENT_TYPES[0]!.value}
              options={APARTMENT_TYPES}
              onChange={(a) => patch({ apartmentType: a as typeof v.apartmentType })}
              error={err("apartmentType")}
            />
          ) : null}
        </Grid>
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
                      ? "border-brand-blue bg-brand-blue text-white"
                      : "border-line text-ink hover:border-brand-blue/40 bg-white"
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      </Group>

      <Group
        title="Amenidades"
        icon={LuSparkles}
        tone="orange"
        description="Activa lo que tiene la propiedad. Aparecen en la ficha de la web y sirven de filtros."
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
                {g.label === "Edificio y condominio" ? (
                  <Switch label="Cowork" checked={cowork} onChange={onCowork} />
                ) : null}
              </div>
            </fieldset>
          ))}
        </div>
      </Group>

      <Group
        title="Otros datos"
        icon={LuPlus}
        tone="pink"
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
