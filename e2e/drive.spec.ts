import { expect, test, type Page } from "@playwright/test";
import { USERS } from "./users";

const pdf = (text: string) => Buffer.from(`%PDF-1.4\n% ${text}\n%%EOF\n`);
const stamp = Date.now();
const FOLDER = `Contratos ${stamp}`;
const OTHER = `Marketing ${stamp}`;
const FILE = `Plantilla arriendo ${stamp}`;
const RENAMED = `Contrato tipo ${stamp}`;
const fileBtn = (page: Page, n: string) =>
  page.getByRole("table").getByRole("button", { name: `${n}.pdf`, exact: true });

async function newFolder(page: Page, name: string) {
  await page.getByRole("button", { name: "Nueva carpeta" }).click();
  const dialog = page.getByRole("dialog", { name: "Nueva carpeta" });
  // El nombre viene propuesto como "Carpeta nueva".
  await expect(dialog.getByLabel("Nombre de la carpeta")).toHaveValue("Carpeta nueva");
  await dialog.getByLabel("Nombre de la carpeta").fill(name);
  await dialog.getByRole("button", { name: "Crear" }).click();
  await expect(page.getByRole("button", { name: name, exact: true })).toBeVisible();
}

async function openMenu(page: Page, name: string, item: string) {
  await page.getByRole("button", { name: `Acciones de ${name}`, exact: true }).click();
  await page.getByRole("menuitem", { name: item }).click();
}

test.describe("drive: administrador", () => {
  test.use({ storageState: USERS.admin.state });

  test("carpetas, archivos validados, busqueda en cascada, mover, descargar y eliminar", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.goto("/panel/archivos?tab=archivos");
    await expect(page.getByRole("heading", { name: "Archivos", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Nueva carpeta" })).toBeVisible();

    await newFolder(page, FOLDER);
    await newFolder(page, OTHER);

    // Subir: un PDF valido a la raiz.
    const input = page.getByLabel("Seleccionar archivos");
    await input.setInputFiles({
      name: `${FILE}.pdf`,
      mimeType: "application/pdf",
      buffer: pdf("a"),
    });
    const table = page.getByRole("table");
    await expect(fileBtn(page, FILE)).toBeVisible();

    // Validaciones: formato no permitido, contenido falso y archivo pesado.
    await input.setInputFiles({
      name: "virus.exe",
      mimeType: "application/octet-stream",
      buffer: Buffer.from("MZ"),
    });
    await expect(page.getByText(/formato no permitido/)).toBeVisible();
    await input.setInputFiles({
      name: "falso.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("esto no es un pdf"),
    });
    await expect(page.getByText(/Se rechazaron por su contenido/)).toBeVisible();
    await expect(table.getByRole("button", { name: /falso/ })).toHaveCount(0);
    await input.setInputFiles({
      name: "enorme.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.concat([pdf("x"), Buffer.alloc(16 * 1024 * 1024)]),
    });
    await expect(page.getByText(/El máximo es 15,0 MB/)).toBeVisible();

    // Mover entre carpetas arrastrando la fila hasta la carpeta.
    await table
      .getByRole("row", { name: new RegExp(FILE) })
      .dragTo(table.getByRole("row", { name: new RegExp(FOLDER) }));
    await expect(fileBtn(page, FILE)).toHaveCount(0);

    // Busqueda en cascada: la carpeta aparece con su archivo debajo.
    await page.getByLabel("Buscar carpetas y archivos").fill(`arriendo ${stamp}`);
    await expect(table.getByRole("button", { name: FOLDER, exact: true })).toBeVisible();
    await expect(fileBtn(page, FILE)).toBeVisible();
    await expect(table.getByRole("button", { name: OTHER, exact: true })).toHaveCount(0);
    await page.getByLabel("Buscar carpetas y archivos").fill("");

    // Descargar.
    await table.getByRole("button", { name: FOLDER, exact: true }).click();
    const downloadPromise = page.waitForEvent("download");
    await fileBtn(page, FILE).click();
    expect((await downloadPromise).suggestedFilename()).toBe(`${FILE}.pdf`);

    // Renombrar el archivo (la extension se conserva) y devolverlo con "Mover a...".
    await openMenu(page, FILE, "Cambiar nombre");
    const rename = page.getByRole("dialog", { name: "Cambiar nombre" });
    await rename.getByLabel("Nombre del archivo").fill(RENAMED);
    await rename.getByRole("button", { name: "Guardar" }).click();
    await expect(fileBtn(page, RENAMED)).toBeVisible();
    await openMenu(page, RENAMED, "Mover a...");
    await page
      .getByRole("dialog", { name: "Mover a" })
      .getByRole("button", { name: OTHER })
      .click();
    await expect(fileBtn(page, RENAMED)).toHaveCount(0);

    // Color y renombrar la carpeta.
    await page.getByRole("button", { name: /^Archivos de utilidad$/ }).click();
    await openMenu(page, OTHER, "Organizar el color");
    await page.getByRole("radio", { name: "Fucsia" }).click();
    await expect(page.getByRole("dialog", { name: "Organizar el color" })).toBeHidden();

    // Eliminar la carpeta advierte que se pierde su contenido.
    await openMenu(page, OTHER, "Eliminar");
    const del = page.getByRole("dialog", { name: "Eliminar carpeta" });
    await expect(del).toContainText("se eliminarán también todos los archivos");
    await del.getByRole("button", { name: "Eliminar todo" }).click();
    await expect(page.getByRole("button", { name: OTHER, exact: true })).toHaveCount(0);

    await openMenu(page, FOLDER, "Eliminar");
    await page
      .getByRole("dialog", { name: "Eliminar carpeta" })
      .getByRole("button", { name: "Eliminar todo" })
      .click();
    await expect(page.getByRole("button", { name: FOLDER, exact: true })).toHaveCount(0);

    // La vista en grilla muestra lo mismo con tarjetas.
    await page.getByRole("button", { name: "Grilla" }).click();
    await expect(page.getByRole("button", { name: "Grilla" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("las carpetas se anidan, se navegan por la ruta y se eliminan con todo su contenido", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const A = `Nivel uno ${stamp}`;
    const B = `Nivel dos ${stamp}`;
    const C = `Destino ${stamp}`;
    const DEEP = `Anexo profundo ${stamp}`;
    await page.goto("/panel/archivos?tab=links");
    await expect(page.getByRole("button", { name: "Nueva carpeta" })).toBeVisible();

    await newFolder(page, A);
    await newFolder(page, C);
    await page.getByRole("table").getByRole("button", { name: A, exact: true }).click();
    // Dentro de una carpeta tambien se crean carpetas (recursivo).
    await newFolder(page, B);
    await page.getByRole("table").getByRole("button", { name: B, exact: true }).click();
    await page.getByLabel("Seleccionar archivos").setInputFiles({
      name: `${DEEP}.pdf`,
      mimeType: "application/pdf",
      buffer: pdf("deep"),
    });
    await expect(fileBtn(page, DEEP)).toBeVisible();

    // La ruta permite volver a cualquier nivel.
    const crumbs = page.getByRole("navigation", { name: "Ubicación" });
    await expect(crumbs.getByRole("button", { name: A, exact: true })).toBeVisible();
    await crumbs.getByRole("button", { name: A, exact: true }).click();
    await expect(
      page.getByRole("table").getByRole("button", { name: B, exact: true }),
    ).toBeVisible();
    await crumbs.getByRole("button", { name: "Links de interés" }).click();

    // La busqueda desde la raiz baja por todos los niveles.
    await page.getByLabel("Buscar carpetas y archivos").fill(`profundo ${stamp}`);
    for (const n of [A, B]) {
      await expect(
        page.getByRole("table").getByRole("button", { name: n, exact: true }),
      ).toBeVisible();
    }
    await expect(fileBtn(page, DEEP)).toBeVisible();
    await expect(page.getByRole("table").getByRole("button", { name: C, exact: true })).toHaveCount(
      0,
    );
    await page.getByLabel("Buscar carpetas y archivos").fill("");

    // Mover una carpeta dentro de otra: no ofrece a la propia carpeta ni a su contenido.
    await openMenu(page, A, "Mover a...");
    const move = page.getByRole("dialog", { name: "Mover a" });
    await expect(move.getByRole("button", { name: B })).toHaveCount(0);
    await move.getByRole("button", { name: C }).click();
    await expect(page.getByRole("table").getByRole("button", { name: A, exact: true })).toHaveCount(
      0,
    );

    // Eliminar la carpeta raiz del arbol elimina todo lo de adentro.
    await openMenu(page, C, "Eliminar");
    await page
      .getByRole("dialog", { name: "Eliminar carpeta" })
      .getByRole("button", { name: "Eliminar todo" })
      .click();
    await expect(page.getByRole("table").getByRole("button", { name: C, exact: true })).toHaveCount(
      0,
    );
    await page.getByLabel("Buscar carpetas y archivos").fill(DEEP);
    await expect(page.getByText("Nada coincide con tu búsqueda.")).toBeVisible();
  });

  test("las dos pestanas son independientes", async ({ page }) => {
    await page.goto("/panel/archivos?tab=links");
    await expect(page.getByRole("link", { name: "Links de interés" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await page.getByRole("link", { name: "Archivos de utilidad" }).click();
    await expect(page).toHaveURL(/tab=archivos/);
  });
});

test.describe("drive: ejecutivo", () => {
  test.use({ storageState: USERS.broker.state });

  test("solo lee: no ve acciones de escritura", async ({ page }) => {
    await page.goto("/panel/archivos?tab=links");
    await expect(page.getByRole("heading", { name: "Archivos", exact: true })).toBeVisible();
    await expect(page.getByLabel("Buscar carpetas y archivos")).toBeVisible();
    await expect(page.getByRole("button", { name: "Nueva carpeta" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Subir archivo" })).toHaveCount(0);
  });
});
