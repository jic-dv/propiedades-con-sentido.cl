"use client";

import {
  LuCircleCheck,
  LuClipboardCheck,
  LuClipboardList,
  LuFlag,
  LuListChecks,
  LuMapPin,
  LuPencil,
} from "react-icons/lu";
import {
  OPERATION_LABEL,
  STATUS_HELP,
  STATUS_LABEL,
  TYPE_LABEL,
  formatPrice,
  propertyStatuses,
} from "../constants";
import { FEATURE_LABEL, formatArea, type FeatureKey } from "../features";
import { optionLabel } from "../options";
import type { PropertyPayload } from "../payload";
import { Group } from "./ui";
import type { Catalogs } from "./types";

type Row = [label: string, value: string | null | undefined];

function Rows({ rows }: { rows: Row[] }) {
  const shown = rows.filter(([, v]) => v !== null && v !== undefined && v !== "");
  if (shown.length === 0) return <p className="text-muted text-sm">Sin datos ingresados.</p>;
  return (
    <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
      {shown.map(([label, value]) => (
        <div key={label} className="border-line flex flex-col border-b pb-2">
          <dt className="text-muted text-xs">{label}</dt>
          <dd className="text-ink text-sm font-medium break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function EditButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="text-brand-blue-text hover:bg-surface-2 inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors"
    >
      <LuPencil aria-hidden="true" className="size-3.5" />
      Editar
    </button>
  );
}

const num = (n: number | null) => (n === null ? null : String(n));

export default function StepSummary({
  payload: p,
  catalogs,
  canPublish,
  onStatus,
  goTo,
}: {
  payload: PropertyPayload;
  catalogs: Catalogs;
  canPublish: boolean;
  onStatus: (s: PropertyPayload["status"]) => void;
  goTo: (step: number) => void;
}) {
  const { main: m, characteristics: c, location: l } = p;
  const customer = catalogs.customers.find((x) => x.id === m.customerId)?.name ?? null;
  const region = catalogs.regions.find((r) => r.id === l.regionId)?.name;
  const commune = catalogs.communes.find((x) => x.id === l.communeId)?.name;
  const address = [l.street, [l.number, l.letter].filter(Boolean).join("")]
    .filter(Boolean)
    .join(" ");
  const amenities = c.amenities.map((k) => FEATURE_LABEL[k as FeatureKey] ?? k);

  return (
    <div className="flex flex-col gap-6">
      <Group
        title="Resumen"
        icon={LuClipboardCheck}
        tone="blue"
        description="Revisa todo antes de guardar. Puedes volver a cualquier paso."
      >
        <div className="flex flex-col gap-1">
          <p className="text-brand-blue-text text-xs font-semibold tracking-wider uppercase">
            {OPERATION_LABEL[m.operation]} · {TYPE_LABEL[m.type]}
          </p>
          <p className="font-display text-ink text-2xl">{m.title || "Sin título"}</p>
          <p className="text-ink text-lg font-semibold tabular-nums">
            {m.price > 0 ? formatPrice(m.price, m.currency) : "Sin precio"}
          </p>
        </div>
      </Group>

      <Group title="1. Información principal" icon={LuClipboardList} tone="blue">
        <div className="-mt-3 flex justify-end">
          <EditButton onClick={() => goTo(0)} label="Editar información principal" />
        </div>
        <Rows
          rows={[
            ["Cliente", customer],
            ["Operación", OPERATION_LABEL[m.operation]],
            ["Tipo de inmueble", TYPE_LABEL[m.type]],
            ["Moneda", m.currency],
            ["Precio", m.price > 0 ? formatPrice(m.price, m.currency) : null],
            ["Destacada", m.highlighted ? "Sí" : "No"],
            ["Disponible desde", m.availableFrom],
            ["Disponible hasta", m.availableTo],
            ["Observaciones internas", m.observations],
          ]}
        />
        {m.description ? (
          <p className="text-muted line-clamp-4 text-sm whitespace-pre-line">{m.description}</p>
        ) : null}
      </Group>

      <Group title="2. Características y amenidades" icon={LuListChecks} tone="green">
        <div className="-mt-3 flex justify-end">
          <EditButton onClick={() => goTo(1)} label="Editar características y amenidades" />
        </div>
        <Rows
          rows={[
            ["Superficie construida", c.builtAreaM2 === null ? null : formatArea(c.builtAreaM2)],
            ["Superficie de terreno", c.landAreaM2 === null ? null : formatArea(c.landAreaM2)],
            ["Dormitorios", c.bedrooms === 0 ? "Estudio" : num(c.bedrooms)],
            ["Baños", num(c.bathrooms)],
            ["Número de pisos", num(c.floors)],
            ["Piso de la unidad", num(c.floorNumber)],
            ["Departamentos por piso", num(c.unitsPerFloor)],
            ["Estacionamientos", num(c.parkingSpots)],
            ["Cobertura", optionLabel.parking(c.parkingCoverage)],
            ["Bodegas", num(c.storageUnits)],
            ["Terrazas", num(c.terraces)],
            ["Superficie de terraza", c.terraceM2 === null ? null : formatArea(c.terraceM2)],
            ["Orientación", optionLabel.orientation(c.orientation)],
            ["Tipo de cocina", optionLabel.kitchen(c.kitchenType)],
            ["Tipo de calefacción", optionLabel.heating(c.heatingType)],
            ["Tipo de casa", optionLabel.house(c.houseType)],
            [
              "Seguridad",
              c.securityTypes
                .map((s) => optionLabel.security(s))
                .filter(Boolean)
                .join(", "),
            ],
            ["Año de construcción", num(c.yearBuilt)],
            [
              "Gastos comunes",
              c.commonExpensesClp === null ? null : formatPrice(c.commonExpensesClp, "CLP"),
            ],
            ["Rol de avalúo", c.cadastralRoll],
            ...c.extras.map((x): Row => [x.label, x.value]),
          ]}
        />
        {amenities.length > 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-muted text-xs">Amenidades ({amenities.length})</p>
            <ul className="flex flex-wrap gap-2">
              {amenities.map((a) => (
                <li
                  key={a}
                  className="bg-accent-soft text-ink rounded-full px-3 py-1 text-xs font-medium"
                >
                  {a}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Group>

      <Group title="3. Ubicación" icon={LuMapPin} tone="orange">
        <div className="-mt-3 flex justify-end">
          <EditButton onClick={() => goTo(2)} label="Editar ubicación" />
        </div>
        <Rows
          rows={[
            ["País", l.country],
            ["Región", region],
            ["Comuna", commune],
            ["Dirección", address],
            ["Referencia", l.reference],
            [
              "Coordenadas (privadas)",
              l.latitude !== null && l.longitude !== null
                ? `${l.latitude.toFixed(5)}, ${l.longitude.toFixed(5)}`
                : "Sin punto en el mapa",
            ],
          ]}
        />
      </Group>

      <Group title="Estado de la propiedad" icon={LuFlag} tone="pink">
        {canPublish ? (
          <fieldset className="flex flex-col gap-3">
            <legend className="text-muted mb-1 text-sm">
              Las propiedades activas se muestran en la web. Puedes cambiar el estado cuando
              quieras.
            </legend>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {propertyStatuses.map((s) => {
                const on = p.status === s;
                return (
                  <label
                    key={s}
                    className={`flex cursor-pointer flex-col gap-1 rounded-2xl border p-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                      on
                        ? "border-accent bg-accent-soft"
                        : "border-line hover:bg-surface-2 bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="status"
                      value={s}
                      checked={on}
                      onChange={() => onStatus(s)}
                      className="sr-only"
                    />
                    <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                      {STATUS_LABEL[s]}
                      {on ? (
                        <LuCircleCheck aria-hidden="true" className="text-accent size-4" />
                      ) : null}
                    </span>
                    <span className="text-muted text-xs leading-snug">{STATUS_HELP[s]}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ) : (
          <p className="text-muted text-sm">
            La propiedad queda como {STATUS_LABEL[p.status].toLowerCase()}. Un administrador la
            activa cuando esté lista.
          </p>
        )}
      </Group>
    </div>
  );
}
