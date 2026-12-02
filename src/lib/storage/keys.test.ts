import { imagePrefix, isWebpHeader, publicImageUrl, variantKey, variantKeys } from "./keys";

const P = "f3cf6376-742c-440c-a486-d778bca1a682";
const I = "b9c48d25-2677-47bd-a72f-e2258d6b023a";

describe("claves de imagen", () => {
  it("arma prefijo y variantes", () => {
    const prefix = imagePrefix(P, I);
    expect(prefix).toBe(`properties/${P}/${I}`);
    expect(variantKey(prefix, "thumb")).toBe(`${prefix}/thumb.webp`);
    expect(variantKeys(prefix)).toHaveLength(2);
    expect(publicImageUrl("https://img.example.com", prefix, "large")).toBe(
      `https://img.example.com/${prefix}/large.webp`,
    );
  });
  it("rechaza ids que no son uuid (evita recorrer rutas)", () => {
    expect(() => imagePrefix("../x", I)).toThrow();
    expect(() => imagePrefix(P, "a/b")).toThrow();
  });
});

describe("isWebpHeader", () => {
  const webp = new Uint8Array([...Buffer.from("RIFF"), 4, 0, 0, 0, ...Buffer.from("WEBP")]);
  it("acepta cabecera RIFF/WEBP", () => expect(isWebpHeader(webp)).toBe(true));
  it("rechaza PNG y archivos cortos", () => {
    expect(isWebpHeader(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe(
      false,
    );
    expect(isWebpHeader(new Uint8Array([1, 2, 3]))).toBe(false);
  });
});
