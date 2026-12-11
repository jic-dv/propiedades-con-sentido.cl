import { expect, test } from "@playwright/test";
import { waitForCaptcha } from "./helpers";
import { SEED_PROPERTY_SLUG, USERS } from "./users";

// Fecha de Chile (no UTC) dentro de n dias: a ciertas horas del dia ambas difieren.
const dayFromNow = (n: number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(
    new Date(Date.now() + n * 86_400_000),
  );

test.describe("agenda de visitas", () => {
  test.use({ storageState: USERS.broker.state });

  test("el ejecutivo publica horarios, un cliente reserva y el horario deja de verse", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const client = `Cliente Agenda ${Date.now()}`;

    // 1. El ejecutivo publica horarios de 09:00 a 11:00 (dos de 60 min) durante tres dias.
    await page.goto("/panel/agenda-visitas?tab=calendario");
    await expect(page.getByRole("heading", { name: "Publicar horarios" })).toBeVisible();
    // Solo se pueden elegir los dias de la semana que caen dentro del rango: los demas salen deshabilitados.
    const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
    const inRange = new Set(
      [2, 3, 4].map((n) => {
        const dow = new Date(`${dayFromNow(n)}T00:00:00Z`).getUTCDay();
        return WEEKDAYS[(dow + 6) % 7];
      }),
    );
    // Si se escribe antes de que la pagina termine de cargar, el formulario restablece las fechas: se reintenta
    // hasta que el rango quede aplicado (solo habilitados los dias que caen dentro).
    await expect(async () => {
      await page.getByLabel("Desde", { exact: true }).fill(dayFromNow(2));
      await page.getByLabel("Hasta", { exact: true }).fill(dayFromNow(4));
      for (const d of WEEKDAYS.filter((w) => !inRange.has(w))) {
        await expect(page.getByRole("checkbox", { name: new RegExp(`^${d}`) })).toBeDisabled({
          timeout: 1_000,
        });
      }
    }).toPass({ timeout: 20_000 });
    for (const d of WEEKDAYS) {
      const box = page.getByRole("checkbox", { name: new RegExp(`^${d}`) });
      if (!inRange.has(d)) {
        await expect(box).toBeDisabled();
        continue;
      }
      // Se hace clic en la etiqueta visible, como un usuario real (el input real esta oculto).
      if (!(await box.isChecked())) {
        await page.locator("label").filter({ has: box }).click();
      }
      await expect(box).toBeChecked();
    }
    await page.getByLabel("Desde las").fill("09:00");
    await page.getByLabel("Hasta las").fill("11:00");
    await page.getByRole("button", { name: "Publicar horarios" }).click();
    await expect(page.getByText(/Se publicaron \d+ horarios|ya estaban publicados/)).toBeVisible();

    // 2. Un cliente abre el calendario desde la ficha y reserva la primera hora libre.
    const openDialog = async () => {
      // La ficha es estatica: justo despues de otras pruebas que cambian la propiedad puede salir una version
      // anterior (sin el boton). Se recarga hasta que llegue la vigente.
      const book = page.getByRole("button", { name: "Agendar visita" });
      await expect(async () => {
        await page.goto(`/propiedades/${SEED_PROPERTY_SLUG}`);
        await expect(book).toBeVisible({ timeout: 5_000 });
      }).toPass({ timeout: 60_000, intervals: [1_000, 2_000, 3_000] });
      await book.click();
      const dialog = page.getByRole("dialog", { name: "Agenda una visita" });
      await expect(dialog.getByRole("group", { name: "Horas" })).toBeVisible();
      return dialog;
    };
    let dialog = await openDialog();
    const times = dialog.getByRole("group", { name: "Horas" }).getByRole("button");
    const chosen = (await times.first().innerText()).trim();
    await times.first().click();
    await dialog.getByLabel("Nombre").fill(client);
    await dialog.getByLabel("Correo").fill(`agenda+${Date.now()}@example.com`);
    await dialog.getByLabel("Teléfono").fill("9 8765 4321");
    await dialog.getByRole("checkbox").check();
    await waitForCaptcha(page, "[role=dialog] form");
    await dialog.getByRole("button", { name: "Agendar visita" }).click();
    await expect(dialog.getByRole("status")).toContainText("Solicitud enviada");

    // 3. Otra persona ya no ve esa hora como libre y se le avisa que fue tomada.
    dialog = await openDialog();
    await expect(
      dialog
        .getByRole("group", { name: "Horas" })
        .getByRole("button", { name: chosen, exact: true }),
    ).toHaveCount(0);
    await expect(dialog.getByText(/ya (fue|fueron) tomados?/)).toBeVisible();

    // 4. El ejecutivo ve la solicitud con todo el detalle, la confirma y luego la cancela: el horario se libera.
    await page.goto("/panel/agenda-visitas");
    const card = page.getByRole("listitem").filter({ hasText: client });
    await expect(card.getByText("Casa de demostración en Providencia")).toBeVisible();
    await expect(card.getByText("Pendiente")).toBeVisible();
    await card.getByRole("button", { name: "Confirmar visita" }).click();
    await expect(page.getByText("Visita confirmada.").first()).toBeVisible();
    await expect(card.getByText("Confirmada")).toBeVisible();
    await card.getByRole("button", { name: "Cancelar" }).click();
    // La cancelacion pide confirmacion en un dialogo propio (no el confirm nativo del navegador).
    await page
      .getByRole("dialog", { name: "Cancelar visita" })
      .getByRole("button", { name: "Sí, cancelar visita" })
      .click();
    await expect(card.getByText("Cancelada")).toBeVisible();

    dialog = await openDialog();
    await expect(
      dialog
        .getByRole("group", { name: "Horas" })
        .getByRole("button", { name: chosen, exact: true }),
    ).toHaveCount(1);

    // 5. Limpieza: se retiran los horarios libres de la prueba.
    await page.goto("/panel/agenda-visitas?tab=calendario");
    await page.getByRole("button", { name: "Retirar horarios libres" }).click();
    await page
      .getByRole("dialog", { name: "Retirar horarios libres" })
      .getByRole("button", { name: "Sí, retirar" })
      .click();
    await expect(page.getByText(/Se retiraron \d+ horarios libres/)).toBeVisible();
  });

  test("el calendario no admite fechas pasados los 31 dias", async ({ page }) => {
    await page.goto("/panel/agenda-visitas?tab=calendario");
    await expect(page.getByLabel("Hasta", { exact: true })).toHaveAttribute(
      "max",
      /\d{4}-\d{2}-\d{2}/,
    );
    const max = await page.getByLabel("Hasta", { exact: true }).getAttribute("max");
    expect(max).toBe(dayFromNow(31));
  });
});

test.describe("agenda de visitas: administracion", () => {
  test.use({ storageState: USERS.admin.state });

  test("el administrador ve las visitas de todos y gestiona el calendario de cada ejecutivo", async ({
    page,
  }) => {
    await page.goto("/panel/agenda-visitas");
    await expect(page.getByRole("heading", { level: 1, name: "Agenda de visitas" })).toBeVisible();
    await expect(page.getByLabel("Ejecutivo", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Calendario" }).click();
    await expect(page).toHaveURL(/tab=calendario/);
    await expect(page.getByLabel("Calendario de")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Publicar horarios" })).toBeVisible();
  });
});
