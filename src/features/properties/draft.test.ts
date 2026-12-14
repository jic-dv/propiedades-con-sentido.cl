import {
  DRAFT_TTL_MS,
  clearAllDrafts,
  draftKey,
  hasContent,
  readDraft,
  writeDraft,
  type DraftStorage,
  type PropertyDraft,
} from "./draft";
import { emptyPayload } from "./payload";

function fakeStorage(quota = Infinity): DraftStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      if (v.length > quota) throw new Error("QuotaExceededError");
      map.set(k, v);
    },
    removeItem: (k) => void map.delete(k),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    },
  };
}

const draft = (over: Partial<PropertyDraft> = {}): PropertyDraft => {
  const payload = emptyPayload();
  payload.main.title = "Casa a medias";
  return { payload, step: 2, reached: 2, savedAt: 1000, draftId: "id-1", base: null, ...over };
};

describe("borrador de propiedad", () => {
  it("guarda y recupera lo escrito, el paso y el id", () => {
    const s = fakeStorage();
    const key = draftKey("u1");
    writeDraft(s, key, draft());
    const found = readDraft(s, key, 2000);
    expect(found?.payload.main.title).toBe("Casa a medias");
    expect(found).toMatchObject({ step: 2, reached: 2, draftId: "id-1" });
  });

  it("no mezcla borradores entre personas ni entre propiedades", () => {
    const s = fakeStorage();
    writeDraft(s, draftKey("u1"), draft());
    expect(readDraft(s, draftKey("u2"), 2000)).toBeNull();
    expect(readDraft(s, draftKey("u1", "propiedad-x"), 2000)).toBeNull();
  });

  it("caduca a la semana y se borra", () => {
    const s = fakeStorage();
    const key = draftKey("u1");
    writeDraft(s, key, draft());
    expect(readDraft(s, key, 1000 + DRAFT_TTL_MS + 1)).toBeNull();
    expect(s.length).toBe(0);
  });

  it("un borrador dañado no rompe el formulario", () => {
    const s = fakeStorage();
    const key = draftKey("u1");
    for (const bad of ["{", "null", "{}", JSON.stringify({ payload: 5, savedAt: 1 })]) {
      s.setItem(key, bad);
      expect(readDraft(s, key, 2)).toBeNull();
    }
  });

  it("completa campos que no existian cuando se guardo y limita el paso", () => {
    const s = fakeStorage();
    const key = draftKey("u1");
    const d = draft({ step: 99 });
    delete (d.payload.main as Partial<typeof d.payload.main>).cowork;
    writeDraft(s, key, d);
    const found = readDraft(s, key, 2000);
    expect(found?.payload.main.cowork).toBe(false);
    expect(found?.step).toBe(3);
  });

  it("avisa si el navegador no deja guardar", () => {
    expect(writeDraft(fakeStorage(10), draftKey("u1"), draft())).toBe(false);
    expect(writeDraft(null, draftKey("u1"), draft())).toBe(false);
  });

  it("al cerrar sesion se borran todos los borradores y nada mas", () => {
    const s = fakeStorage();
    s.setItem("otra-cosa", "1");
    writeDraft(s, draftKey("u1"), draft());
    writeDraft(s, draftKey("u1", "x"), draft());
    clearAllDrafts(s);
    expect(s.length).toBe(1);
    expect(s.getItem("otra-cosa")).toBe("1");
  });

  it("distingue si hay algo escrito", () => {
    const initial = emptyPayload();
    expect(hasContent(emptyPayload(), initial)).toBe(false);
    const changed = emptyPayload();
    changed.location.street = "Av. Siempre Viva";
    expect(hasContent(changed, initial)).toBe(true);
  });
});
