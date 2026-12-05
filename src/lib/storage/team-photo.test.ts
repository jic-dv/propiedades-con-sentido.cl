import { checkAvatarFile } from "./avatar";
import {
  TEAM_PHOTO_MAX_INPUT_BYTES,
  TEAM_PHOTO_MAX_INPUT_LABEL,
  TEAM_PHOTO_MIN_PX,
  TEAM_PHOTO_SIZE_PX,
  teamPhotoKey,
} from "./team-photo";

const U = "f3cf6376-742c-440c-a486-d778bca1a682";
const I = "b9c48d25-2677-47bd-a72f-e2258d6b023a";
const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];

const file = (name: string, size: number, bytes: number[]) => ({
  name,
  size,
  slice: (a: number, b: number) => ({
    arrayBuffer: async () => new Uint8Array(bytes).slice(a, b).buffer,
  }),
});

describe("foto del equipo", () => {
  it("la salida es más grande que el mínimo de entrada", () => {
    expect(TEAM_PHOTO_SIZE_PX).toBeGreaterThanOrEqual(TEAM_PHOTO_MIN_PX);
  });

  it("la clave queda bajo team/ y exige identificadores válidos", () => {
    expect(teamPhotoKey(U, I)).toBe(`team/${U}/${I}.webp`);
    expect(() => teamPhotoKey("x", I)).toThrow();
  });

  it("valida con el límite propio de la foto del equipo", async () => {
    const limit = { maxBytes: TEAM_PHOTO_MAX_INPUT_BYTES, label: TEAM_PHOTO_MAX_INPUT_LABEL };
    // 3 MB: pasa con el límite del equipo (6 MB) pero no con el de avatar (2 MB).
    const big = file("foto.png", 3 * 1024 * 1024, png);
    expect((await checkAvatarFile(big, limit)).ok).toBe(true);
    expect((await checkAvatarFile(big)).ok).toBe(false);
    const tooBig = file("foto.png", TEAM_PHOTO_MAX_INPUT_BYTES + 1, png);
    expect((await checkAvatarFile(tooBig, limit)).ok).toBe(false);
    expect((await checkAvatarFile(file("foto.gif", 100, png), limit)).ok).toBe(false);
  });
});
