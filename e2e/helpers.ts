import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

/** Espera a que Turnstile (claves de prueba) entregue su token antes de enviar un formulario. */
export async function waitForCaptcha(page: Page, scope = "form") {
  await expect(page.locator(`${scope} input[name="captchaToken"]`).first()).not.toHaveValue("", {
    timeout: 20_000,
  });
}

export async function login(page: Page, email: string, password: string) {
  await page.goto("/ingresar");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await waitForCaptcha(page);
  await page.getByRole("button", { name: "Ingresar" }).click();
}
