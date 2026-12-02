import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { clientEnv } from "@/lib/env/client";
import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/types/database";
import { DEFAULT_LOCALE, findSection } from "@/features/cms/registry";
import { mergeContent } from "@/features/cms/schema";

// Lecturas de la web publica. Usan un cliente anonimo sin cookies (la RLS decide que es publico) y se
// guardan en cache; las acciones del panel invalidan las etiquetas "cms" y "properties" con updateTag.

export const PUBLIC_PAGE_SIZE = 12;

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
  description: string;
  operation: Database["public"]["Enums"]["property_operation"];
  type: Database["public"]["Enums"]["property_type"];
  price: number;
  currency: Database["public"]["Enums"]["price_currency"];
  bedrooms: number | null;
  bathrooms: number | null;
  built_area_m2: number | null;
  commune: string | null;
  cover: { prefix: string; width: number | null; height: number | null } | null;
};

export type PropertyFilters = {
  operation?: Database["public"]["Enums"]["property_operation"];
  type?: Database["public"]["Enums"]["property_type"];
  communeId?: number;
  currency?: Database["public"]["Enums"]["price_currency"];
  minPrice?: number;
  maxPrice?: number;
  minBedrooms?: number;
  sort?: PropertySort;
  page: number;
};

export const PROPERTY_SORTS = ["recientes", "antiguas", "precio_asc", "precio_desc"] as const;
export type PropertySort = (typeof PROPERTY_SORTS)[number];

export async function listProperties(
  filters: PropertyFilters,
): Promise<{ rows: PublicProperty[]; total: number }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("properties");
  let query = anon()
    .from("properties")
    .select(
      "id, slug, title, description, operation, type, price, currency, bedrooms, bathrooms, built_area_m2, commune:communes(name), cover:property_images(storage_key, width, height)",
      { count: "exact" },
    )
    .eq("status", "publicada")
    .is("deleted_at", null)
    .eq("cover.position", 0);
  const sort = filters.sort ?? "recientes";
  query =
    sort === "precio_asc" || sort === "precio_desc"
      ? query.order("price", { ascending: sort === "precio_asc" })
      : query.order("published_at", { ascending: sort === "antiguas" });
  query = query
    .order("id", { ascending: false })
    .range((filters.page - 1) * PUBLIC_PAGE_SIZE, filters.page * PUBLIC_PAGE_SIZE - 1);
  if (filters.operation) query = query.eq("operation", filters.operation);
  if (filters.type) query = query.eq("type", filters.type);
  if (filters.communeId) query = query.eq("commune_id", filters.communeId);
  if (filters.minBedrooms) query = query.gte("bedrooms", filters.minBedrooms);
  // El precio solo se compara dentro de una misma moneda.
  if (filters.currency && (filters.minPrice !== undefined || filters.maxPrice !== undefined)) {
    query = query.eq("currency", filters.currency);
    if (filters.minPrice !== undefined) query = query.gte("price", filters.minPrice);
    if (filters.maxPrice !== undefined) query = query.lte("price", filters.maxPrice);
  }
  const { data, count } = await query;

  const rows = (data ?? []).map((r) => {
    const cover = r.cover[0];
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      description: r.description,
      operation: r.operation,
      type: r.type,
      price: r.price,
      currency: r.currency,
      bedrooms: r.bedrooms,
      bathrooms: r.bathrooms,
      built_area_m2: r.built_area_m2,
      commune: r.commune?.name ?? null,
      cover: cover ? { prefix: cover.storage_key, width: cover.width, height: cover.height } : null,
    };
  });
  return { rows, total: count ?? 0 };
}

export type PublicPropertyDetail = PublicProperty & {
  parking_spots: number | null;
  land_area_m2: number | null;
  common_expenses_clp: number | null;
  region: string | null;
  published_at: string | null;
  updated_at: string;
  images: { id: string; prefix: string; width: number | null; height: number | null }[];
  broker: string | null;
};

export async function getProperty(slug: string): Promise<PublicPropertyDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("properties");
  const db = anon();
  const { data: p } = await db
    .from("properties")
    .select(
      "id, slug, title, description, operation, type, price, currency, bedrooms, bathrooms, parking_spots, built_area_m2, land_area_m2, common_expenses_clp, owner_id, published_at, updated_at, commune:communes(name, region:regions(name)), property_images(id, storage_key, width, height, position)",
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
    common_expenses_clp: p.common_expenses_clp,
    commune: p.commune?.name ?? null,
    region: p.commune?.region?.name ?? null,
    published_at: p.published_at,
    updated_at: p.updated_at,
    cover: first ? { prefix: first.prefix, width: first.width, height: first.height } : null,
    images,
    broker: broker ? `${broker.first_name} ${broker.last_name}` : null,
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

export async function listCommunes(): Promise<{ id: number; name: string }[]> {
  "use cache";
  cacheLife("days");
  const { data } = await anon().from("communes").select("id, name").order("name");
  return data ?? [];
}
