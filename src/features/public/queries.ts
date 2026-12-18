import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { clientEnv } from "@/lib/env/client";
import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";
import { DEFAULT_LOCALE, findSection } from "@/features/cms/registry";
import { mergeContent } from "@/features/cms/schema";
import { optionLabel, type AreaUnit } from "@/features/properties/options";
import { areaSummaryOf } from "@/features/properties/areas";
import { areaUnits, detailRows } from "@/features/properties/details";
import type { Currency } from "@/features/properties/constants";
import {
  readAttributes,
  readFeatures,
  type Attribute,
  type FeatureKey,
} from "@/features/properties/features";

// Lecturas de la web publica. Usan un cliente anonimo sin cookies (la RLS decide que es publico) y se
// guardan en cache; las acciones del panel invalidan las etiquetas "cms" y "properties" con updateTag.

function anon() {
  return createClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export type SectionContent = { visible: boolean; content: Record<string, string> };

export async function getSection(pageKey: string, sectionKey: string): Promise<SectionContent> {
  "use cache";
  cacheLife("hours");
  cacheTag("cms");
  // Sin contenido guardado se usan los valores por defecto definidos en el registro.
  const def = findSection(pageKey, sectionKey);
  if (!def) return { visible: false, content: {} };
  // Se lee con la clave de servicio solo para saber si la seccion esta oculta: la RLS publica no
  // devuelve filas no publicadas y, sin esto, una seccion oculta se confundiria con "sin contenido".
  const { data } = await createAdminClient()
    .from("cms_sections")
    .select("content, is_published")
    .eq("page_key", pageKey)
    .eq("section_key", sectionKey)
    .eq("locale", DEFAULT_LOCALE)
    .maybeSingle();
  if (data && !data.is_published) return { visible: false, content: {} };
  return { visible: true, content: mergeContent(def, data?.content) };
}

export type PublicProperty = {
  id: string;
  slug: string;
  title: string;
  operation: Database["public"]["Enums"]["property_operation"];
  type: Database["public"]["Enums"]["property_type"];
  price: number;
  currency: Database["public"]["Enums"]["price_currency"];
  bedrooms: number | null;
  bathrooms: number | null;
  parking_spots: number | null;
  built_area_m2: number | null;
  land_area_m2: number | null;
  /** Superficie util y de terraza (en m²), del jsonb de caracteristicas. */
  useful_area_m2: number | null;
  terrace_m2: number | null;
  /** Número de bodegas (del campo "Número de bodegas"). */
  storage_units: number | null;
  commune: string | null;
  region: string | null;
  published_at: string | null;
  highlighted: boolean;
  features: FeatureKey[];
  cover: { prefix: string; width: number | null; height: number | null } | null;
  /** Primeras fotos para el carrusel de la tarjeta (miniaturas); `photos` es el total. */
  images: { prefix: string }[];
  photos: number;
};

/** Fotos que viajan al navegador por tarjeta; el resto se ve en la ficha. */
export const CARD_IMAGES = 8;

/** Tope de propiedades que se envian al explorador del home, que filtra en el navegador. */
export const PUBLIC_LISTING_LIMIT = 500;

/**
 * Todas las propiedades publicadas en formato liviano (sin descripcion). Una corredora boutique tiene
 * decenas o cientos: filtrar en el navegador da filtros instantaneos y conteos por opcion sin una
 * consulta por cambio. Si se acercara al tope, conviene volver a filtrar en el servidor.
 */
export async function listPublishedProperties(): Promise<PublicProperty[]> {
  "use cache";
  // Horas: la CDN sirve la portada y las fichas sin ir al servidor. Los cambios del panel invalidan la etiqueta
  // "properties" al instante, asi que no hay que esperar a que venza.
  cacheLife("hours");
  cacheTag("properties");
  const { data } = await anon()
    .from("properties")
    .select(
      "id, slug, title, operation, type, price, currency, bedrooms, bathrooms, parking_spots, built_area_m2, land_area_m2, published_at, highlighted, features, commune:communes(name, region:regions(name)), images:property_images(storage_key, width, height, position), photos:property_images(count)",
    )
    .eq("status", "publicada")
    .is("deleted_at", null)
    .order("position", { referencedTable: "images", ascending: true })
    .order("highlighted", { ascending: false })
    .order("published_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(PUBLIC_LISTING_LIMIT);

  // Superficie util y terraza viven en el jsonb de caracteristicas, que el rol anonimo no lee: se piden en el
  // servidor solo para las propiedades publicadas.
  const extras = new Map<
    string,
    { useful: number | null; terrace: number | null; storage: number | null }
  >();
  const ids = (data ?? []).map((r) => r.id);
  if (ids.length > 0) {
    const { data: rows } = await createAdminClient()
      .from("properties")
      .select("id, characteristics, storage_units")
      .in("id", ids);
    for (const row of rows ?? []) {
      const { useful, terrace } = areaSummaryOf("", row.characteristics);
      extras.set(row.id, { useful, terrace, storage: row.storage_units });
    }
  }

  return (data ?? []).map((r) => {
    const cover = r.images[0];
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      operation: r.operation,
      type: r.type,
      price: r.price,
      currency: r.currency,
      bedrooms: r.bedrooms,
      bathrooms: r.bathrooms,
      parking_spots: r.parking_spots,
      built_area_m2: r.built_area_m2,
      land_area_m2: r.land_area_m2,
      useful_area_m2: extras.get(r.id)?.useful ?? null,
      terrace_m2: extras.get(r.id)?.terrace ?? null,
      storage_units: extras.get(r.id)?.storage ?? null,
      published_at: r.published_at,
      highlighted: r.highlighted,
      features: readFeatures(r.features),
      commune: r.commune?.name ?? null,
      region: r.commune?.region?.name ?? null,
      cover: cover ? { prefix: cover.storage_key, width: cover.width, height: cover.height } : null,
      images: r.images.slice(0, CARD_IMAGES).map((i) => ({ prefix: i.storage_key })),
      photos: (r.photos[0] as { count?: number } | undefined)?.count ?? 0,
    };
  });
}

export type PublicPropertyDetail = Omit<PublicProperty, "images" | "highlighted"> & {
  description: string;
  common_expenses: number | null;
  common_expenses_currency: Currency;
  /** Con exclusividad: se destaca en la ficha. */
  exclusive: boolean;
  /** Espacio apto como cowork (trabajo compartido). */
  cowork: boolean;
  /** Filas de detalle publicas ("Etiqueta", "valor"), sin datos internos del corredor. */
  details: [string, string][];
  /** Unidad elegida para las superficies principales. */
  area_units: { built: AreaUnit; land: AreaUnit };
  attributes: Attribute[];
  created_at: string;
  updated_at: string;
  storage_units: number | null;
  floors: number | null;
  year_built: number | null;
  orientation: string | null;
  cadastral_roll: string | null;
  /** Coordenadas aproximadas (3 decimales, unos 100 m): la ubicacion exacta nunca sale del CRM. */
  latitude: number | null;
  longitude: number | null;
  images: { id: string; prefix: string; width: number | null; height: number | null }[];
  broker: string | null;
  /** Telefono publico del ejecutivo que publico la propiedad. */
  broker_phone: string | null;
};

/** Redondea a 3 decimales para mostrar la zona y no el punto exacto. */
function approx(n: number | null | undefined): number | null {
  return typeof n === "number" ? Math.round(n * 1000) / 1000 : null;
}

export async function getProperty(slug: string): Promise<PublicPropertyDetail | null> {
  "use cache";
  // Horas: la CDN sirve la portada y las fichas sin ir al servidor. Los cambios del panel invalidan la etiqueta
  // "properties" al instante, asi que no hay que esperar a que venza.
  cacheLife("hours");
  cacheTag("properties");
  const db = anon();
  const { data: p } = await db
    .from("properties")
    .select(
      "id, slug, title, description, operation, type, price, currency, bedrooms, bathrooms, parking_spots, built_area_m2, land_area_m2, common_expenses, common_expenses_currency, exclusive, cowork, owner_id, published_at, created_at, updated_at, features, attributes, commune:communes(name, region:regions(name)), property_images(id, storage_key, width, height, position)",
    )
    .eq("slug", slug)
    .eq("status", "publicada")
    .is("deleted_at", null)
    .order("position", { referencedTable: "property_images", ascending: true })
    .maybeSingle();
  if (!p) return null;

  const { data: broker } = await db
    .from("public_brokers")
    .select("first_name, last_name")
    .eq("id", p.owner_id)
    .maybeSingle();
  // Telefono y correo del ejecutivo: la ficha los usa para WhatsApp, llamada y correo. Se leen en el servidor
  // (los perfiles no son legibles por el rol anonimo) y solo de ejecutivos activos con esta propiedad publicada.
  const { data: brokerContact } = await createAdminClient()
    .from("profiles")
    .select("phone")
    .eq("id", p.owner_id)
    .eq("status", "active")
    .maybeSingle();

  // Las coordenadas no son legibles por el rol anonimo (la API REST no las expone): se leen aqui, en
  // el servidor, solo para la ficha de una propiedad publicada. Mismo caso para los datos del registro.
  const { data: extra } = await createAdminClient()
    .from("properties")
    .select(
      "latitude, longitude, cadastral_roll, storage_units, floors, year_built, orientation, characteristics",
    )
    .eq("id", p.id)
    .maybeSingle();

  const units = areaUnits(extra?.characteristics);
  const images = p.property_images.map((i) => ({
    id: i.id,
    prefix: i.storage_key,
    width: i.width,
    height: i.height,
  }));
  const first = images[0];
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    description: p.description,
    operation: p.operation,
    type: p.type,
    price: p.price,
    currency: p.currency,
    bedrooms: p.bedrooms,
    bathrooms: p.bathrooms,
    parking_spots: p.parking_spots,
    built_area_m2: p.built_area_m2,
    land_area_m2: p.land_area_m2,
    ...(() => {
      const a = areaSummaryOf(p.type, extra?.characteristics);
      return { useful_area_m2: a.useful, terrace_m2: a.terrace };
    })(),
    common_expenses: p.common_expenses === null ? null : Number(p.common_expenses),
    common_expenses_currency: p.common_expenses_currency,
    exclusive: p.exclusive,
    cowork: p.cowork,
    details: extra
      ? detailRows({
          type: p.type,
          built_area_m2: p.built_area_m2,
          land_area_m2: p.land_area_m2,
          storage_units: extra.storage_units,
          floors: extra.floors,
          year_built: extra.year_built,
          orientation: extra.orientation,
          cadastral_roll: extra.cadastral_roll,
          characteristics: extra.characteristics,
        })
      : [],
    area_units: {
      built: units.built ?? "m2",
      land: units.land ?? "m2",
    },
    commune: p.commune?.name ?? null,
    region: p.commune?.region?.name ?? null,
    published_at: p.published_at,
    features: readFeatures(p.features),
    attributes: readAttributes(p.attributes),
    photos: images.length,
    created_at: p.created_at,
    updated_at: p.updated_at,
    storage_units: extra?.storage_units ?? null,
    floors: extra?.floors ?? null,
    year_built: extra?.year_built ?? null,
    orientation: optionLabel.orientation(extra?.orientation),
    cadastral_roll: extra?.cadastral_roll ?? null,
    latitude: approx(extra?.latitude),
    longitude: approx(extra?.longitude),
    cover: first ? { prefix: first.prefix, width: first.width, height: first.height } : null,
    images,
    broker: broker ? `${broker.first_name} ${broker.last_name}` : null,
    broker_phone: brokerContact?.phone ?? null,
  };
}

export async function listSitemapEntries(): Promise<{ slug: string; updated_at: string }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("properties");
  // Tope de 1000 filas por consulta de PostgREST; con mas propiedades habria que paginar.
  const { data } = await anon()
    .from("properties")
    .select("slug, updated_at")
    .eq("status", "publicada")
    .is("deleted_at", null)
    .order("updated_at", { ascending: false })
    .limit(1000);
  return data ?? [];
}
