import { expect, test } from "@playwright/test";
import { login } from "./helpers";
import { USERS } from "./users";

test.describe("sin sesion", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("el panel redirige a ingresar", async ({ page }) => {
    await page.goto("/panel/propiedades");
    await expect(page).toHaveURL(/\/ingresar/);
  });

  test("credenciales incorrectas muestran un error generico", async ({ page }) => {
    await login(page, USERS.broker.email, "clave-incorrecta-123");
    await expect(page.getByText("Correo o contraseña incorrectos.")).toBeVisible();
    await expect(page).toHaveURL(/\/ingresar/);
  });
});

test.describe("corredor", () => {
  test.use({ storageState: USERS.broker.state });

  test("el menu de cuenta de la web lleva al panel y permite cerrar sesion", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Ir a mi cuenta" }).click();
    await expect(page.getByRole("link", { name: "Ir al panel" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Iniciar sesión" })).toHaveCount(0);
    await page.getByRole("link", { name: "Ir al panel" }).click();
    await expect(page).toHaveURL(/\/panel/);
  });

  test("ve su menu y no ve administracion", async ({ page }) => {
    await page.goto("/panel");
    const nav = page.getByRole("navigation", { name: "Principal" });
    await expect(nav.getByRole("link", { name: "Propiedades" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Usuarios" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Roles y permisos" })).toHaveCount(0);
  });

  test("ve sus solicitudes de propiedades, sin filtro por corredor, y puede actualizarlas", async ({
    page,
  }) => {
    await page.goto("/panel");
    const nav = page.getByRole("navigation", { name: "Principal" });
    await expect(nav.getByRole("link", { name: "Solicitudes" })).toBeVisible();
    // El dashboard muestra las solicitudes con un boton para volver a pedirlas.
    await expect(page.getByRole("heading", { name: /Solicitudes de propiedades/ })).toBeVisible();
    await page.getByRole("button", { name: "Actualizar" }).click();
    await expect(page.getByRole("button", { name: "Actualizar" })).toBeEnabled();

    await nav.getByRole("link", { name: "Solicitudes" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Solicitudes" })).toBeVisible();
    await expect(page.getByLabel("Corredor")).toHaveCount(0);
  });

  test("una URL de administracion le es negada en el servidor", async ({ page }) => {
    await page.goto("/panel/usuarios");
    await expect(page).toHaveURL(/\/panel\?motivo=sin-permiso/);
    await expect(page.getByText("No tienes permiso para acceder a esa sección.")).toBeVisible();
  });

  test("crea, lista y elimina una propiedad", async ({ page }) => {
    const title = `Propiedad E2E ${Date.now()}`;
    await page.goto("/panel/propiedades/nueva");

    // Validacion
    await page.getByLabel("Título").fill("abc");
    await page.getByRole("button", { name: "Crear propiedad" }).click();
    await expect(page.getByText("Mínimo 5 caracteres")).toBeVisible();
    await expect(page.getByText("Ingresa un precio")).toBeVisible();

    // Alta
    await page.getByLabel("Título").fill(title);
    await page.getByLabel("Precio").fill("95000000");
    await page.getByRole("button", { name: "Crear propiedad" }).click();
    await expect(page).toHaveURL(/\/panel\/propiedades\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

    // Aparece en la lista (tabla y grilla)
    await page.goto(`/panel/propiedades?q=${encodeURIComponent(title)}`);
    await expect(page.getByRole("link", { name: title })).toBeVisible();
    await page.goto(`/panel/propiedades?q=${encodeURIComponent(title)}&vista=grilla`);
    await expect(page.getByRole("link", { name: title })).toBeVisible();

    // Baja logica
    await page.getByRole("link", { name: title }).click();
    await page.getByRole("button", { name: "Eliminar propiedad" }).click();
    await expect(page).toHaveURL(/\/panel\/propiedades$/);
    await page.goto(`/panel/propiedades?q=${encodeURIComponent(title)}`);
    await expect(page.getByText("No hay propiedades con estos filtros.")).toBeVisible();
  });
});

test.describe("superadmin", () => {
  test.use({ storageState: USERS.admin.state });

  test("ve todas las solicitudes y puede filtrarlas por corredor", async ({ page }) => {
    await page.goto("/panel/solicitudes");
    await expect(page.getByRole("heading", { level: 1, name: "Solicitudes" })).toBeVisible();
    await expect(page.getByLabel("Corredor")).toBeVisible();
  });

  test("ve estadisticas globales y la administracion", async ({ page }) => {
    await page.goto("/panel");
    await expect(page.getByText("Estadísticas de toda la plataforma.")).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Principal" });
    for (const name of ["Usuarios", "Roles y permisos", "Contenidos"]) {
      await expect(nav.getByRole("link", { name })).toBeVisible();
    }
  });

  test("un cambio de contenido se refleja de inmediato en la web", async ({ page }) => {
    const marker = `Texto E2E ${Date.now()}`;
    await page.goto("/panel/contenidos/inicio/about");
    const body = page.getByLabel("Texto");
    // Si una ejecucion anterior se interrumpio y dejo su marcador, se descarta para no volver a guardarlo.
    const previous = (await body.inputValue()).replace(/Texto E2E \d+/g, "");

    try {
      await body.fill(marker);
      await page.getByRole("button", { name: "Guardar contenido" }).click();
      await expect(page.getByText("Contenido guardado.")).toBeVisible();

      await page.goto("/");
      await expect(page.getByText(marker)).toBeVisible();
    } finally {
      // Restaura siempre el valor original, aunque la prueba falle, para no dejar texto de prueba en la web.
      await page.goto("/panel/contenidos/inicio/about");
      await page.getByLabel("Texto").fill(previous);
      await page.getByRole("button", { name: "Guardar contenido" }).click();
      await expect(page.getByText("Contenido guardado.")).toBeVisible();
    }
  });

  test("un enlace peligroso en el CMS se rechaza", async ({ page }) => {
    await page.goto("/panel/contenidos/inicio/hero");
    await page.getByLabel("Botón principal: destino").fill("javascript:alert(1)");
    await page.getByRole("button", { name: "Guardar contenido" }).click();
    await expect(page.getByText(/Usa una ruta que empiece con/)).toBeVisible();
  });
});
