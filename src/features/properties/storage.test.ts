import { storageLabel } from "./storage";

describe("storageLabel", () => {
  it("el interruptor sin número dice solo Bodega", () => {
    expect(storageLabel(true, null)).toEqual({ count: null, plural: false });
    expect(storageLabel(true, 0)).toEqual({ count: null, plural: false });
  });

  it("con número cuenta las bodegas, singular o plural", () => {
    expect(storageLabel(true, 1)).toEqual({ count: 1, plural: false });
    expect(storageLabel(true, 5)).toEqual({ count: 5, plural: true });
  });

  it("el número solo, sin el interruptor, también cuenta", () => {
    expect(storageLabel(false, 3)).toEqual({ count: 3, plural: true });
    expect(storageLabel(false, 1)).toEqual({ count: 1, plural: false });
  });

  it("sin interruptor ni número no muestra nada", () => {
    expect(storageLabel(false, null)).toBeNull();
    expect(storageLabel(false, 0)).toBeNull();
  });
});
