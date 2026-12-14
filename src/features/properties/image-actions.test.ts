const deleted: string[] = [];
const inserted: unknown[] = [];
let existing: { id: string }[] = [];
let ownerFilter: string | null = null;
let owned = true;
let insertError: { message: string } | null = null;
let canManageAll = false;

jest.mock("next/cache", () => ({ revalidatePath: jest.fn(), updateTag: jest.fn() }));
jest.mock("@/lib/auth/dal", () => ({
  requirePermission: async () => ({ id: "yo" }),
  can: () => canManageAll,
}));
jest.mock("@/lib/storage/keys", () => ({
  ...jest.requireActual<object>("@/lib/storage/keys"),
}));
jest.mock("@/lib/env/client", () => ({ clientEnv: {} }));
jest.mock("@/lib/env/server", () => ({ serverEnv: {} }));
jest.mock("@/lib/storage/s3", () => ({
  deleteObjects: async (keys: string[]) => void deleted.push(...keys),
  headObject: async () => ({ size: 100 }),
  readFirstBytes: async () => new TextEncoder().encode("RIFF0000WEBP"),
  presignPut: async (key: string) => `https://subir/${key}`,
}));
jest.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    from: (table: string) => {
      const q: Record<string, unknown> = {};
      const chain = () => q;
      Object.assign(q, {
        select: chain,
        is: chain,
        order: chain,
        limit: chain,
        eq: (column: string, value: string) => {
          if (column === "owner_id") ownerFilter = value;
          return q;
        },
        in: async () => ({ data: existing, error: null }),
        maybeSingle: async () =>
          table === "properties"
            ? { data: owned ? { id: "p", property_images: [{ count: 0 }] } : null }
            : { data: null },
        insert: async (rows: unknown[]) => {
          if (!insertError) inserted.push(...rows);
          return { error: insertError };
        },
      });
      return q;
    },
  }),
}));

import { confirmImageUploadsAction, requestImageUploadsAction } from "./image-actions";

const PROPERTY = "11111111-1111-4111-8111-111111111111";
const IMAGE = "22222222-2222-4222-8222-222222222222";
const input = { propertyId: PROPERTY, images: [{ imageId: IMAGE, width: 10, height: 10 }] };

beforeEach(() => {
  deleted.length = 0;
  inserted.length = 0;
  existing = [];
  ownerFilter = null;
  owned = true;
  insertError = null;
  canManageAll = false;
});

describe("confirmar subida de fotos", () => {
  it("registra una foto valida", async () => {
    expect(await confirmImageUploadsAction(input)).toEqual({ ok: true, saved: 1 });
    expect(inserted).toHaveLength(1);
    expect(deleted).toHaveLength(0);
  });

  it("repetir la confirmacion no inserta de nuevo ni borra los archivos", async () => {
    existing = [{ id: IMAGE }];
    expect(await confirmImageUploadsAction(input)).toEqual({ ok: true, saved: 1 });
    expect(inserted).toHaveLength(0);
    expect(deleted).toHaveLength(0);
  });

  it("si falla el registro conserva los archivos para reintentar", async () => {
    insertError = { message: "timeout" };
    expect((await confirmImageUploadsAction(input)).ok).toBe(false);
    expect(deleted).toHaveLength(0);
  });

  it("si ya no caben, borra lo subido", async () => {
    insertError = { message: "LIMIT_IMAGES" };
    expect((await confirmImageUploadsAction(input)).ok).toBe(false);
    expect(deleted).toHaveLength(2);
  });

  it("solo deja tocar propiedades propias a quien no gestiona todas", async () => {
    owned = false;
    const res = await confirmImageUploadsAction(input);
    expect(res).toEqual({ ok: false, message: "Propiedad no encontrada." });
    expect(ownerFilter).toBe("yo");
    expect(deleted).toHaveLength(0);
    const upload = await requestImageUploadsAction({
      propertyId: PROPERTY,
      files: [{ large: 10, thumb: 5 }],
    });
    expect(upload.ok).toBe(false);
  });

  it("quien gestiona todas no se filtra por dueño", async () => {
    canManageAll = true;
    await confirmImageUploadsAction(input);
    expect(ownerFilter).toBeNull();
  });
});
