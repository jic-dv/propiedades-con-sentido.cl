"use client";

import {
  LuClipboardCheck,
  LuClipboardList,
  LuListChecks,
  LuMapPin,
  LuPencil,
} from "react-icons/lu";
import { OPERATION_LABEL, STATUS_LABEL, TYPE_LABEL, formatPrice } from "../constants";
import { FEATURE_LABEL, formatArea, type FeatureKey } from "../features";
import { BUILDING_FLOORS_MORE, countLabel, optionLabel } from "../options";
import type { AreaKey, PropertyPayload } from "../payload";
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
  goTo,
}: {
  payload: PropertyPayload;
  catalogs: Catalogs;
  goTo: (step: number) => void;
}) {
  const { main: m, characteristics: c, location: l } = p;
  const area = (m2: number | null, key: AreaKey) =>
    m2 === null ? null : formatArea(m2, c.areaUnits[key] ?? "m2");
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
            ["Estado", STATUS_LABEL[p.status]],
            ["Cliente", customer],
            ["Operación", OPERATION_LABEL[m.operation]],
            [
              "Porcentaje de administración",
              m.operation === "arriendo_administracion" && m.adminFeePct
                ? `${m.adminFeePct} %`
                : null,
            ],
            ["Tipo de inmueble", TYPE_LABEL[m.type]],
            ["Con exclusividad", m.exclusive ? "Sí" : "No"],
            ["Cowork", m.cowork ? "Sí" : "No"],
            ["Moneda", m.currency],
            ["Precio", m.price > 0 ? formatPrice(m.price, m.currency) : null],
            [
              "Gastos comunes",
              m.commonExpenses === null
                ? null
                : formatPrice(m.commonExpenses, m.commonExpensesCurrency),
            ],
            ["Comisión", m.commissionPct ? `${m.commissionPct} %` : null],
            [
              "Contribuciones",
              m.contributions === null ? null : formatPrice(m.contributions, "CLP"),
            ],
            ["Año de adquisición", num(m.acquisitionYear)],
            ["Forma de adquisición", optionLabel.acquisition(m.acquisitionMethod)],
            [
              "Deuda con el banco",
              m.bankDebt === null ? null : formatPrice(m.bankDebt, m.bankDebtCurrency),
            ],
            ["Institución de la deuda", m.debtInstitution],
            ["Requiere aval", m.requiresGuarantor ? "Sí" : "No"],
            ["Tiene letrero", m.hasSign ? "Sí" : "No"],
            ["Llaves en la oficina", m.keysInOffice ? "Sí" : "No"],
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
            ["Ambientes", countLabel(c.rooms)],
            ["Dormitorios", c.bedrooms === 0 ? "Estudio" : num(c.bedrooms)],
            ["Baños", num(c.bathrooms)],
            ["Baños de servicio", countLabel(c.serviceBathrooms)],
            ["Suites", num(c.suites)],
            ["Salas de estar", num(c.livingRooms)],
            ["Estacionamientos", countLabel(c.parkingSpots)],
            ["Cobertura", optionLabel.parking(c.parkingCoverage)],
            ["Número de bodegas", num(c.storageUnits)],
            ["Terrazas", num(c.terraces)],
            ["Pisos de la propiedad", num(c.floors)],
            ["Piso", num(c.floorNumber)],
            [
              "Pisos del edificio",
              c.buildingFloors === null
                ? null
                : c.buildingFloors >= BUILDING_FLOORS_MORE
                  ? "Más de 50"
                  : String(c.buildingFloors),
            ],
            ["Departamentos por piso", num(c.unitsPerFloor)],
            ["Nombre de la unidad", c.unitName],
            ["Año de construcción", num(c.yearBuilt)],
            ["Sector", c.sector],
            ["Manzana", c.block],
            ["Rol inmueble", c.cadastralRoll],
            ["Rol bodega", c.storageRoll],
            ["Rol estacionamiento", c.parkingRoll],
            ["Superficie total construida", area(c.builtAreaM2, "built")],
            ["Superficie útil", area(c.usefulAreaM2, "useful")],
            ["Superficie de terreno", area(c.landAreaM2, "land")],
            ["Superficie cubierta", area(c.coveredAreaM2, "covered")],
            ["Superficie descubierta", area(c.uncoveredAreaM2, "uncovered")],
            ["Superficie balcón", area(c.balconyM2, "balcony")],
            ["Superficie terraza", area(c.terraceM2, "terrace")],
            ["Superficie espacios comunes", area(c.commonAreaM2, "common")],
            ["Condición", optionLabel.condition(c.condition)],
            ["Orientación", optionLabel.orientation(c.orientation)],
            ["Tipo de cocina", optionLabel.kitchen(c.kitchenType)],
            ["Tipo de calefacción", optionLabel.heating(c.heatingType)],
            ["Tipo de casa", m.type === "casa" ? optionLabel.house(c.houseType) : null],
            [
              "Tipo de departamento",
              m.type === "departamento"
                ? optionLabel.apartment(c.apartmentType ?? "tradicional")
                : null,
            ],
            ["Tipo de gas", optionLabel.gas(c.gasType)],
            ["Tipo de agua caliente", optionLabel.hotWater(c.hotWaterType)],
            ["Tipo de ventanas", optionLabel.windows(c.windowType)],
            [
              "Seguridad",
              c.securityTypes
                .map((s) => optionLabel.security(s))
                .filter(Boolean)
                .join(", "),
            ],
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
            ["Etapa", l.stage],
            ["Condominio", l.condominium],
            ["Dirección completa (privada)", l.fullAddress],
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
    </div>
  );
}
