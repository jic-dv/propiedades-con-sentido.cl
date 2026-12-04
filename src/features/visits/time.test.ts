import { addDays, chileDateKey, chileInstant, chileTime, generateSlots, weekdayOf } from "./time";

describe("chileInstant", () => {
  it("usa el horario de verano (UTC-3) en diciembre", () => {
    expect(chileInstant("2026-12-10", "09:00").toISOString()).toBe("2026-12-10T12:00:00.000Z");
  });
  it("usa el horario de invierno (UTC-4) en julio", () => {
    expect(chileInstant("2026-07-10", "09:00").toISOString()).toBe("2026-07-10T13:00:00.000Z");
  });
  it("es reversible con chileDateKey y chileTime", () => {
    const at = chileInstant("2026-12-24", "23:30");
    expect(chileDateKey(at)).toBe("2026-12-24");
    expect(chileTime(at)).toBe("23:30");
  });
});

describe("fechas", () => {
  it("suma dias cruzando el mes", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
  it("calcula el dia de la semana", () => {
    expect(weekdayOf("2026-12-07")).toBe(1); // lunes
  });
});

describe("generateSlots", () => {
  const base = { start: "09:00", end: "12:00", minutes: 60 };
  it("crea bloques consecutivos solo en los dias elegidos", () => {
    // 7 al 13 de dic. 2026: lunes a domingo; se piden lunes y miercoles.
    const slots = generateSlots({
      ...base,
      from: "2026-12-07",
      to: "2026-12-13",
      weekdays: [1, 3],
    });
    expect(slots).toHaveLength(6);
    expect(slots[0]!.startsAt.toISOString()).toBe("2026-12-07T12:00:00.000Z");
    expect(slots[0]!.endsAt.toISOString()).toBe("2026-12-07T13:00:00.000Z");
  });
  it("descarta el ultimo bloque si no cabe completo", () => {
    const slots = generateSlots({
      from: "2026-12-07",
      to: "2026-12-07",
      weekdays: [1],
      start: "09:00",
      end: "11:00",
      minutes: 45,
    });
    expect(slots).toHaveLength(2); // 09:00 y 09:45; el de 10:30 terminaria a las 11:15
  });
});
