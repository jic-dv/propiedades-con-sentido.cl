import { activityLabel, entityHref } from "./labels";

const ID = "f3cf6376-742c-440c-a486-d778bca1a682";

describe("actividad", () => {
  it("traduce acciones conocidas y deja las desconocidas", () => {
    expect(activityLabel("properties.insert")).toBe("creó la propiedad");
    expect(activityLabel("otra.cosa")).toBe("otra.cosa");
  });
  it("enlaza solo entidades que siguen existiendo", () => {
    expect(entityHref("properties.insert", "properties", ID)).toBe(`/panel/propiedades/${ID}`);
    expect(entityHref("clients.update", "clients", ID)).toBeNull();
    expect(entityHref("properties.delete", "properties", ID)).toBeNull();
    expect(entityHref("cms_sections.insert", "cms_sections", ID)).toBeNull();
    expect(entityHref("clients.insert", "clients", null)).toBeNull();
  });
});
