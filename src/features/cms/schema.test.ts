import { findSection } from "./registry";
import { buildSectionSchema, isSafeUrl, mergeContent } from "./schema";

const hero = findSection("inicio", "hero")!;

describe("isSafeUrl", () => {
  it.each(["", "/propiedades", "https://example.com/a"])("acepta %p", (u) =>
    expect(isSafeUrl(u)).toBe(true),
  );
  it.each([
    "javascript:alert(1)",
    "//evil.example.com",
    "http://example.com",
    "data:text/html,x",
    "/a b",
    "/\\evil",
  ])("rechaza %p", (u) => expect(isSafeUrl(u)).toBe(false));
});

describe("buildSectionSchema", () => {
  const ok = {
    title: "T",
    subtitle: "S",
    cta_label: "Ver",
    cta_href: "/propiedades",
    secondary_label: "Otro",
    secondary_href: "/#contacto",
  };
  it("acepta valores validos e ignora campos extra", () => {
    const r = buildSectionSchema(hero).parse({ ...ok, extra: "x" });
    expect(r).toEqual(ok);
  });
  it("rechaza enlaces peligrosos y textos largos", () => {
    expect(
      buildSectionSchema(hero).safeParse({ ...ok, cta_href: "javascript:alert(1)" }).success,
    ).toBe(false);
    expect(buildSectionSchema(hero).safeParse({ ...ok, title: "x".repeat(121) }).success).toBe(
      false,
    );
  });
});

describe("mergeContent", () => {
  it("usa defaults para campos vacios o ausentes", () => {
    const r = mergeContent(hero, { title: "Mi titulo", subtitle: "  " });
    expect(r.title).toBe("Mi titulo");
    expect(r.subtitle).toBe(hero.defaults.subtitle);
    expect(r.cta_label).toBe(hero.defaults.cta_label);
  });
  it("tolera contenido corrupto", () => {
    expect(mergeContent(hero, null).title).toBe(hero.defaults.title);
    expect(mergeContent(hero, [1, 2]).title).toBe(hero.defaults.title);
    expect(mergeContent(hero, { title: 5 }).title).toBe(hero.defaults.title);
  });
});
