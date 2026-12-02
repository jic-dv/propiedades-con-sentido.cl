import { expect, test as setup } from "@playwright/test";
import { login } from "./helpers";
import { USERS } from "./users";

// Un inicio de sesion por rol; el resto de las pruebas reutiliza el estado guardado
// (el login tiene limite de intentos por IP).
for (const role of ["admin", "broker"] as const) {
  setup(`sesion de ${role}`, async ({ page }) => {
    const u = USERS[role];
    await login(page, u.email, u.password);
    await expect(page).toHaveURL(/\/panel/);
    await page.context().storageState({ path: u.state });
  });
}
