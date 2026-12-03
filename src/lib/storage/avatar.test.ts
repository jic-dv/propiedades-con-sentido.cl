import {
  AVATAR_MAX_INPUT_BYTES,
  avatarKey,
  avatarUrl,
  checkAvatarFile,
  detectAvatarFormat,
  initialsOf,
} from "./avatar";

const U = "f3cf6376-742c-440c-a486-d778bca1a682";
const I = "b9c48d25-2677-47bd-a72f-e2258d6b023a";

const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const jpeg = [0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0];
const webp = [...Buffer.from("RIFF"), 4, 0, 0, 0, ...Buffer.from("WEBP")];
const avif = [0, 0, 0, 0x20, ...Buffer.from("ftypavif")];
const gif = [...Buffer.from("GIF89a"), 0, 0, 0, 0, 0, 0];

function file(name: string, size: number, bytes: number[]) {
  return {
    name,
    size,
    slice: (a: number, b: number) => ({
      arrayBuffer: async () => new Uint8Array(bytes).slice(a, b).buffer,
    }),
  };
}

describe("detectAvatarFormat", () => {
  it("reconoce los cinco formatos validos por su cabecera", () => {
    expect(detectAvatarFormat(new Uint8Array(png))).toBe("png");
    expect(detectAvatarFormat(new Uint8Array(jpeg))).toBe("jpeg");
    expect(detectAvatarFormat(new Uint8Array(webp))).toBe("webp");
    expect(detectAvatarFormat(new Uint8Array(avif))).toBe("avif");
  });
  it("rechaza GIF, SVG, texto y archivos cortos", () => {
    expect(detectAvatarFormat(new Uint8Array(gif))).toBeNull();
    expect(detectAvatarFormat(new Uint8Array([...Buffer.from("<svg xmlns=")]))).toBeNull();
    expect(detectAvatarFormat(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});

describe("checkAvatarFile", () => {
  it("acepta cada extension valida con su cabecera real", async () => {
    for (const [name, bytes] of [
      ["a.png", png],
      ["a.jpg", jpeg],
      ["a.JPEG", jpeg],
      ["a.webp", webp],
      ["a.avif", avif],
    ] as const) {
      expect(await checkAvatarFile(file(name, 1000, [...bytes]))).toEqual({ ok: true });
    }
  });
  it("rechaza extensiones no permitidas", async () => {
    for (const name of ["a.gif", "a.svg", "a.bmp", "a.pdf", "a"]) {
      expect((await checkAvatarFile(file(name, 1000, png))).ok).toBe(false);
    }
  });
  it("rechaza un archivo con extension valida pero contenido distinto", async () => {
    expect((await checkAvatarFile(file("falso.png", 1000, gif))).ok).toBe(false);
  });
  it("rechaza lo que pasa del maximo y lo vacio", async () => {
    expect((await checkAvatarFile(file("a.png", AVATAR_MAX_INPUT_BYTES + 1, png))).ok).toBe(false);
    expect((await checkAvatarFile(file("a.png", 0, png))).ok).toBe(false);
    expect((await checkAvatarFile(file("a.png", AVATAR_MAX_INPUT_BYTES, png))).ok).toBe(true);
  });
});

describe("claves y utilidades", () => {
  it("arma la clave y la URL", () => {
    expect(avatarKey(U, I)).toBe(`avatars/${U}/${I}.webp`);
    expect(avatarUrl("https://img.example.com", avatarKey(U, I))).toBe(
      `https://img.example.com/avatars/${U}/${I}.webp`,
    );
    expect(avatarUrl("https://img.example.com", null)).toBeNull();
  });
  it("rechaza ids que no son uuid", () => {
    expect(() => avatarKey("../x", I)).toThrow();
  });
  it("iniciales", () => {
    expect(initialsOf("marcela", "Espinoza")).toBe("ME");
    expect(initialsOf("Ana", null)).toBe("A");
  });
});
