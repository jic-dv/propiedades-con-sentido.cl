import { CMS } from "./entries-cms";
import { PROPERTY } from "./entries-property";
import { UI } from "./entries-ui";
import { de } from "./de";
import { en } from "./en";
import { fr } from "./fr";
import { pt } from "./pt";

const tables = { UI, CMS, PROPERTY };
const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");

describe("traducciones", () => {
  for (const [name, table] of Object.entries(tables)) {
    it(`${name}: todas las frases tienen los cuatro idiomas y las mismas variables`, () => {
      for (const [es, row] of Object.entries(table)) {
        expect(row).toHaveLength(4);
        for (const text of row) {
          expect(text.trim()).not.toBe("");
          expect(vars(text)).toBe(vars(es));
        }
      }
    });
  }

  it("los cuatro idiomas comparten las mismas claves", () => {
    const keys = Object.keys(en).sort();
    for (const m of [pt, fr, de]) expect(Object.keys(m).sort()).toEqual(keys);
  });
});
