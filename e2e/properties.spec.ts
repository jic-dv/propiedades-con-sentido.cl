import { expect, test, type Page } from "@playwright/test";
import { makePng } from "./helpers";
import { USERS } from "./users";

// Creacion, edicion, fotos y eliminacion de propiedades bajo condiciones adversas (recargas y cortes de red).
test.use({ storageState: USERS.admin.state });
test.describe.configure({ mode: "serial" });

const STORAGE = "**/storage/v1/s3/**";
const photos = (n: number, from = 1) =>
  Array.from({ length: n }, (_, i) => ({
    name: `foto-${from + i}.png`,
    mimeType: "image/png",
    buffer: makePng(320, 240, [(from + i) * 8, 120, 200]),
  }));

const next = (page: Page) => page.getByRole("button", { name: "Siguiente" }).click();

async function fillMain(page: Page, title: string) {
  await page.getByLabel("Título").fill(title);
  await page.getByLabel("Precio").fill("95000000");
}

async function fillLocation(page: Page) {
  await page.getByRole("button", { name: "Región" }).click();
  await page.getByRole("option").first().click();
  await page.getByRole("button", { name: "Comuna" }).click();
  await page.getByRole("option").first().click();
}

/** Crea una propiedad y deja la pagina en la pestaña de fotos. */
async function createForPhotos(page: Page, title: string) {
  await page.goto("/panel/propiedades/nueva");
  await fillMain(page, title);
  await next(page);
  await next(page);
  await fillLocation(page);
  await next(page);
  await page.getByRole("button", { name: "Guardar y subir fotos" }).click();
  await expect(page).toHaveURL(/tab=fotos/);
  await expect(page.getByRole("heading", { name: "Imágenes" })).toBeVisible();
}

async function deleteCurrent(page: Page) {
  await page.goto(page.url().split("?")[0]!);
  await page.getByRole("button", { name: "Eliminar propiedad" }).click();
  const dialog = page.getByRole("dialog", { name: "Eliminar propiedad" });
  await dialog.getByRole("button", { name: "Sí, eliminar" }).click();
  await expect(page).toHaveURL(/\/panel\/propiedades$/);
}

const counter = (page: Page, n: number) => page.getByText(new RegExp(`^${n} de 30\\.`));
const covers = (page: Page) =>
  page
    .locator("section[aria-labelledby=imagenes] ul img")
    .evaluateAll((els) => els.map((e) => (e as HTMLImageElement).src));

test("el borrador sobrevive a recargas, cortes y cierres y no duplica al guardar", async ({
  page,
  context,
}) => {
  const title = `Borrador E2E ${Date.now()}`;
  await page.goto("/panel/propiedades/nueva");
  await fillMain(page, title);
  await next(page);
  await page.getByRole("switch", { name: "Piscina" }).click();
  await expect(page.getByText(/Borrador guardado en este equipo/)).toBeVisible();

  // Recarga inmediata: mismo paso y mismos datos.
  await page.reload();
  await expect(page.getByText("Recuperamos tu borrador")).toBeVisible();
  await expect(page.getByRole("switch", { name: "Piscina" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await page.getByRole("button", { name: "Atrás" }).click();
  await expect(page.getByLabel("Título")).toHaveValue(title);

  // Desde el listado se puede retomar.
  await page.goto("/panel/propiedades");
  await expect(page.getByText("Tienes una propiedad sin terminar:")).toBeVisible();
  await page.getByRole("link", { name: "Continuar" }).click();
  await expect(page.getByLabel("Título")).toHaveValue(title);

  await next(page);
  await next(page);
  await fillLocation(page);
  await next(page);

  // Sin conexion no se puede guardar, pero nada se pierde.
  await context.setOffline(true);
  await expect(page.getByText(/Sin conexión a internet/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Guardar", exact: true })).toBeDisabled();
  await context.setOffline(false);

  // El servidor no responde: se avisa y el formulario sigue igual.
  await page.route("**/panel/propiedades/nueva", (route) =>
    route.request().method() === "POST" ? route.abort() : route.fallback(),
  );
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByText(/No pudimos conectar con el servidor/).first()).toBeVisible();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
  await page.unroute("**/panel/propiedades/nueva");

  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page).toHaveURL(/\/panel\/propiedades\/[0-9a-f-]{36}/);
  const url = page.url();

  // Volver a "Nueva propiedad" sin recargar: el formulario esta vacio y no pisa la anterior.
  await page.getByRole("link", { name: "Propiedades", exact: true }).first().click();
  await page.getByRole("link", { name: "Nueva propiedad" }).click();
  await expect(page.getByLabel("Título")).toHaveValue("");
  await expect(page.getByText("Recuperamos tu borrador")).toHaveCount(0);

  // Guardada: ya no queda borrador, y hay una sola.
  await page.goto("/panel/propiedades/nueva");
  await expect(page.getByLabel("Título")).toHaveValue("");
  await expect(page.getByText("Recuperamos tu borrador")).toHaveCount(0);
  await page.goto(`/panel/propiedades?q=${encodeURIComponent(title)}`);
  await expect(page.getByRole("link", { name: title })).toHaveCount(1);

  // Edicion: los cambios sin guardar tambien sobreviven y se pueden descartar o guardar.
  await page.goto(url.split("?")[0]!);
  await page.getByLabel("Título").fill(`${title} editada`);
  await expect(page.getByText(/Borrador guardado en este equipo/)).toBeVisible();
  await page.reload();
  await expect(page.getByText("Recuperamos tus cambios sin guardar")).toBeVisible();
  await expect(page.getByLabel("Título")).toHaveValue(`${title} editada`);
  await page.getByRole("button", { name: "Descartar cambios" }).click();
  await expect(page.getByLabel("Título")).toHaveValue(title);
  await page.reload();
  await expect(page.getByText("Recuperamos tus cambios sin guardar")).toHaveCount(0);

  await page.goto(url.split("?")[0]!);
  await deleteCurrent(page);
});

test("sube 5 fotos, reordena sin saltos y elimina", async ({ page }) => {
  test.setTimeout(120_000);
  await createForPhotos(page, `Fotos 5 E2E ${Date.now()}`);
  await page.locator("#files").setInputFiles(photos(5));
  await expect(counter(page, 5)).toBeVisible({ timeout: 60_000 });
  await expect(page.locator("[data-pending]")).toHaveCount(0);

  const before = await covers(page);
  // Guardado lento: el orden elegido no debe "devolverse" en ningun momento.
  await page.route("**/panel/propiedades/**", async (route) => {
    if (route.request().method() === "POST") await new Promise((r) => setTimeout(r, 1500));
    await route.fallback();
  });
  await page.getByRole("button", { name: "Hacer portada" }).nth(3).click();
  const expected = [before[4], ...before.slice(0, 4)];
  const seen: string[][] = [];
  for (let i = 0; i < 25; i++) {
    seen.push(await covers(page));
    await page.waitForTimeout(150);
  }
  expect(seen.every((s) => s[0] !== before[0])).toBe(true);
  expect(seen.at(-1)).toHaveLength(expected.length);
  await page.unroute("**/panel/propiedades/**");
  const after = await covers(page);
  await page.reload();
  await expect.poll(() => covers(page)).toEqual(after);

  // Un clic sobre la foto la amplia; arrastrarla desde la imagen la mueve sin ampliarla.
  const tiles = page.locator("section[aria-labelledby=imagenes] ul > li");
  await tiles.first().getByRole("button", { name: "Ampliar imagen 1" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await tiles.nth(2).scrollIntoViewIfNeeded();
  const from = (await tiles.nth(2).locator("img").boundingBox())!;
  const to = (await tiles.nth(0).locator("img").boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 25 });
  await page.mouse.up();
  const dragged = [after[2], after[0], after[1], after[3], after[4]];
  await expect.poll(() => covers(page)).toEqual(dragged);
  await expect(page.getByText("Orden de las imágenes guardado.").first()).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await expect.poll(() => covers(page)).toEqual(dragged);
  await deleteCurrent(page);
});

test("30 fotos: recarga y corte a mitad no pierden ninguna y la 31 se rechaza", async ({
  page,
  context,
}) => {
  test.setTimeout(240_000);
  await createForPhotos(page, `Fotos 30 E2E ${Date.now()}`);

  await page.route(STORAGE, async (route) => {
    await new Promise((r) => setTimeout(r, 250));
    await route.continue();
  });
  await page.locator("#files").setInputFiles(photos(30));
  await expect(page.locator("[data-pending]").first()).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Progreso de la subida" })).toBeVisible();

  // Recarga a mitad de la subida: se retoma sola.
  await expect(page.locator("[data-pending]")).not.toHaveCount(30, { timeout: 60_000 });
  page.once("dialog", (d) => void d.accept());
  await page.reload();
  await expect(page.locator("[data-pending]").first()).toBeVisible();

  // Se corta internet: quedan guardadas y se reanudan al volver.
  await context.setOffline(true);
  await expect(page.getByText(/pendientes? de subir/)).toBeVisible({ timeout: 60_000 });
  await context.setOffline(false);

  await expect(page.locator("[data-pending]")).toHaveCount(0, { timeout: 180_000 });
  await expect(counter(page, 30)).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("#files")).toBeDisabled();
  await page.reload();
  await expect(counter(page, 30)).toBeVisible();
  expect(new Set(await covers(page)).size).toBe(30);
  await deleteCurrent(page);
});

test("una foto dañada o una subida fallida no hacen perder las demas", async ({ page }) => {
  test.setTimeout(120_000);
  await createForPhotos(page, `Fotos fallas E2E ${Date.now()}`);
  let broken = true;
  await page.route(STORAGE, (route) => (broken ? route.abort() : route.continue()));
  await page
    .locator("#files")
    .setInputFiles([
      ...photos(3),
      { name: "rota.png", mimeType: "image/png", buffer: Buffer.from("no soy una imagen") },
    ]);
  await expect(page.getByText("3 fotos pendientes de subir.", { exact: false })).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByText(/rota\.png/).first()).toBeVisible();
  broken = false;
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(counter(page, 3)).toBeVisible({ timeout: 60_000 });
  await deleteCurrent(page);
});

test("la marca de agua es opcional y queda grabada en la foto solo si se pide", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await createForPhotos(page, `Marca E2E ${Date.now()}`);
  const toggle = page.getByRole("switch", { name: /marca de agua/ });
  await expect(toggle).toHaveAttribute("aria-checked", "false");

  // Color del punto donde va la tarjeta blanca del logo (abajo a la derecha) en la foto ya publicada.
  const corner = (index: number) =>
    page
      .locator("section[aria-labelledby=imagenes] ul img")
      .nth(index)
      .evaluate(async (el) => {
        const blob = await (await fetch((el as HTMLImageElement).src)).blob();
        const bitmap = await createImageBitmap(blob);
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(bitmap, 0, 0);
        const side = Math.min(bitmap.width, bitmap.height);
        const x = bitmap.width - Math.round(side * 0.025) - 6;
        const y = bitmap.height - Math.round(side * 0.025) - Math.round(bitmap.width * 0.07);
        return [...ctx.getImageData(x, y, 1, 1).data].slice(0, 3);
      });

  await page.locator("#files").setInputFiles(photos(1));
  await expect(counter(page, 1)).toBeVisible({ timeout: 60_000 });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await page.locator("#files").setInputFiles(photos(1));
  await expect(counter(page, 2)).toBeVisible({ timeout: 60_000 });

  expect((await corner(0))[0]).toBeLessThan(60);
  expect((await corner(1))[0]).toBeGreaterThan(200);

  // La eleccion se recuerda al volver.
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
  await toggle.click();
  await deleteCurrent(page);
});

test("un departamento con terraza muestra util, terraza y su suma en el CRM, la tarjeta y la ficha", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const title = `Depto terraza E2E ${Date.now()}`;
  await page.goto("/panel/propiedades/nueva");
  await fillMain(page, title);
  await page.getByRole("button", { name: "Tipo de inmueble" }).click();
  await page.getByRole("option", { name: "Departamento" }).click();
  await next(page);
  await page.getByLabel("Superficie útil", { exact: true }).fill("54,5");
  await page.getByLabel("Superficie terraza", { exact: true }).fill("8");
  await next(page);
  await fillLocation(page);
  await next(page);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page).toHaveURL(/\/panel\/propiedades\/[0-9a-f-]{36}$/);
  const url = page.url();

  // CRM: la tarjeta de la lista
  await page.goto(`/panel/propiedades?q=${encodeURIComponent(title)}`);
  await expect(page.getByText("8 m² terraza")).toBeVisible();
  await expect(page.getByText("62,5 m² útil total")).toBeVisible();

  // Web: tarjeta y ficha
  await page.goto("/");
  await page.locator("#propiedades").getByLabel("Buscar propiedades").fill(title);
  const card = page.locator("#propiedades li").filter({ hasText: title });
  await expect(card.getByText("62,5 m² útiles")).toBeVisible();
  await expect(card.getByText("8 m² terraza")).toBeVisible();
  await card.getByRole("link", { name: title }).click();
  const facts = page.getByRole("list", { name: "Datos principales" });
  await expect(facts.getByText("54,5 m²")).toBeVisible();
  await expect(facts.getByText("8 m²", { exact: true })).toBeVisible();
  await expect(facts.getByText("62,5 m²")).toBeVisible();
  await expect(facts.getByText("Total útil")).toBeVisible();

  await page.goto(url);
  await page.getByRole("button", { name: "Eliminar propiedad" }).click();
  await page
    .getByRole("dialog", { name: "Eliminar propiedad" })
    .getByRole("button", { name: "Sí, eliminar" })
    .click();
  await expect(page).toHaveURL(/\/panel\/propiedades$/);
});

test("si la propiedad incluye la amenidad Terraza, la ficha y la tarjeta la muestran con su ícono", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const title = `Terraza sin metros E2E ${Date.now()}`;
  await page.goto("/panel/propiedades/nueva");
  await fillMain(page, title);
  await page.getByRole("button", { name: "Tipo de inmueble" }).click();
  await page.getByRole("option", { name: "Departamento" }).click();
  await next(page);
  await page.getByRole("switch", { name: "Terraza", exact: true }).click();
  await next(page);
  await fillLocation(page);
  await next(page);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page).toHaveURL(/\/panel\/propiedades\/[0-9a-f-]{36}$/);
  const url = page.url();

  await page.goto("/");
  await page.locator("#propiedades").getByLabel("Buscar propiedades").fill(title);
  await expect(page.getByRole("list", { name: "Características principales" })).toHaveText(
    "Terraza",
  );
  await page.locator("#propiedades h3").getByRole("link", { name: title }).click();
  const fact = page
    .getByRole("list", { name: "Datos principales" })
    .getByRole("listitem")
    .filter({ hasText: "Terraza" });
  await expect(fact).toContainText("Sí");
  await expect(fact.locator("svg")).toHaveCount(1);

  await page.goto(url);
  await page.getByRole("button", { name: "Eliminar propiedad" }).click();
  await page
    .getByRole("dialog", { name: "Eliminar propiedad" })
    .getByRole("button", { name: "Sí, eliminar" })
    .click();
  await expect(page).toHaveURL(/\/panel\/propiedades$/);
});
