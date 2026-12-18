import type { PublicProperty } from "../queries";
import {
  EMPTY_FILTERS,
  activeCount,
  applyFilters,
  countBy,
  countFeatures,
  parseQuery,
  type Filters,
} from "./filter";

function prop(over: Partial<PublicProperty>): PublicProperty {
  return {
    id: over.slug ?? "x",
    slug: "x",
    title: "Propiedad",
    operation: "venta",
    type: "casa",
    price: 100,
    currency: "CLP",
    bedrooms: null,
    bathrooms: null,
    parking_spots: null,
    built_area_m2: null,
    land_area_m2: null,
    useful_area_m2: null,
    terrace_m2: null,
    storage_units: null,
    commune: "Castro",
    region: "Región de Los Lagos",
    published_at: "2026-11-01T00:00:00Z",
    highlighted: false,
    features: [],
    cover: null,
    images: [],
    photos: 0,
    ...over,
  };
}

const list = [
  prop({
    slug: "casa",
    title: "Casa con quincho",
    bedrooms: 3,
    bathrooms: 2,
    features: ["piscina"],
    price: 200,
  }),
  prop({
    slug: "campo",
    type: "agricola",
    title: "Campo frente al canal",
    land_area_m2: 127_500,
    features: ["vista_al_mar", "agua"],
    commune: "Curaco de Vélez",
    price: 500,
    published_at: "2026-12-01T00:00:00Z",
  }),
  prop({
    slug: "depto",
    type: "departamento",
    operation: "arriendo",
    currency: "UF",
    price: 25,
    bedrooms: 2,
    features: ["piscina", "agua"],
  }),
];

const f = (over: Partial<Filters>): Filters => ({ ...EMPTY_FILTERS, ...over });
const slugs = (l: PublicProperty[]) => l.map((p) => p.slug);

describe("explorador de propiedades", () => {
  it("entiende cantidades en el texto libre", () => {
    expect(parseQuery("Castro, piscina, 3 dormitorios")).toEqual({
      words: ["castro", "piscina"],
      bedrooms: 3,
    });
  });

  it("busca por comuna, caracteristica y dormitorios sin importar tildes", () => {
    expect(slugs(applyFilters(list, f({ q: "curaco de velez" })))).toEqual(["campo"]);
    expect(slugs(applyFilters(list, f({ q: "piscinas" })))).toEqual(["casa", "depto"]);
    expect(slugs(applyFilters(list, f({ q: "3 dormitorios" })))).toEqual(["casa"]);
  });

  it("filtra por superficie de terreno y caracteristicas combinadas", () => {
    expect(slugs(applyFilters(list, f({ landMin: 100_000 })))).toEqual(["campo"]);
    expect(slugs(applyFilters(list, f({ features: ["piscina", "agua"] })))).toEqual(["depto"]);
  });

  it("compara precios solo dentro de la moneda elegida", () => {
    expect(slugs(applyFilters(list, f({ currency: "UF", maxPrice: 30 })))).toEqual(["depto"]);
    expect(slugs(applyFilters(list, f({ currency: "CLP", minPrice: 150 })))).toEqual([
      "campo",
      "casa",
    ]);
  });

  it("cuenta opciones manteniendo los demas filtros", () => {
    const filters = f({ operation: "venta", features: ["agua"] });
    const ops = countBy(list, filters, "operation", (p) => p.operation);
    expect(Object.fromEntries(ops)).toEqual({ venta: 1, arriendo: 1 });
    const feats = countFeatures(list, f({ operation: "venta" }));
    expect(feats.get("piscina")).toBe(1);
    expect(feats.get("agua")).toBe(1);
  });

  it("ordena por precio dentro de cada moneda y cuenta filtros activos", () => {
    expect(slugs(applyFilters(list, f({ sort: "precio_desc" })))).toEqual([
      "campo",
      "casa",
      "depto",
    ]);
    expect(activeCount(f({ q: "x", bedrooms: 2, features: ["agua", "gas"] }))).toBe(4);
  });
});

describe("orden por defecto", () => {
  it("muestra primero las destacadas y luego las mas recientes", () => {
    const items = [
      prop({ slug: "vieja", published_at: "2026-01-01T00:00:00Z" }),
      prop({ slug: "nueva", published_at: "2026-11-01T00:00:00Z" }),
      prop({ slug: "destacada", published_at: "2026-02-01T00:00:00Z", highlighted: true }),
    ];
    expect(applyFilters(items, EMPTY_FILTERS).map((p) => p.slug)).toEqual([
      "destacada",
      "nueva",
      "vieja",
    ]);
  });
});
