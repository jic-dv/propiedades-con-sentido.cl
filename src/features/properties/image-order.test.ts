import { moveId, resolveOrder } from "./image-order";

describe("orden de fotos", () => {
  it("mantiene el orden elegido mientras el servidor todavia devuelve el anterior", () => {
    expect(resolveOrder(["a", "b", "c"], ["c", "a", "b"])).toEqual(["c", "a", "b"]);
  });

  it("agrega al final las fotos nuevas y quita las eliminadas", () => {
    expect(resolveOrder(["a", "b", "d"], ["c", "b", "a"])).toEqual(["b", "a", "d"]);
  });

  it("sin orden propio usa el del servidor", () => {
    expect(resolveOrder(["a", "b"], null)).toEqual(["a", "b"]);
  });

  it("mueve una foto a otra posicion y ignora movimientos imposibles", () => {
    const ids = ["a", "b", "c", "d"];
    expect(moveId(ids, "d", 0)).toEqual(["d", "a", "b", "c"]);
    expect(moveId(ids, "a", 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveId(ids, "z", 1)).toBe(ids);
    expect(moveId(ids, "a", 9)).toBe(ids);
  });
});
