import { rangeStart } from "./date-range";

describe("rangeStart", () => {
  const now = new Date("2026-12-03T15:00:00Z"); // jueves 3 de diciembre, hora de Chile

  it("todas no filtra", () => {
    expect(rangeStart("todas", now)).toBeUndefined();
  });
  it("mes empieza el dia 1 a medianoche de Chile", () => {
    expect(rangeStart("mes", now)).toBe("2026-12-01T03:00:00.000Z");
  });
  it("semana empieza el lunes", () => {
    expect(rangeStart("semana", now)).toBe("2026-11-30T03:00:00.000Z");
  });
});
