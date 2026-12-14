import { watermarkRect } from "./watermark";

const LOGO = [1297, 510] as const;

describe("marca de agua", () => {
  it.each([
    [1600, 1200],
    [480, 360],
    [900, 1600],
    [1600, 400],
    [64, 48],
  ])("queda dentro de la foto %ix%i, abajo a la derecha y sin deformarse", (w, h) => {
    const r = watermarkRect(w, h, ...LOGO);
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.y).toBeGreaterThanOrEqual(0);
    expect(r.x + r.width).toBeLessThanOrEqual(w);
    expect(r.y + r.height).toBeLessThanOrEqual(h);
    expect(r.x).toBeGreaterThan(w / 2);
    expect(r.y).toBeGreaterThan(h / 2);
    expect(r.height).toBeLessThanOrEqual(Math.ceil(h / 5));
    expect(Math.abs(r.height - (r.width * LOGO[1]) / LOGO[0])).toBeLessThanOrEqual(1);
  });

  it("en una foto 4:3 no la corta el recorte 3:2 de las tarjetas", () => {
    const r = watermarkRect(1600, 1200, ...LOGO);
    const visibleBottom = 1200 - (1200 - 1600 / 1.5) / 2;
    expect(r.y + r.height).toBeLessThanOrEqual(visibleBottom);
  });

  it("guarda la misma proporcion en la foto y en la miniatura", () => {
    const large = watermarkRect(1600, 1200, ...LOGO);
    const thumb = watermarkRect(480, 360, ...LOGO);
    expect(thumb.width / 480).toBeCloseTo(large.width / 1600, 2);
  });
});
