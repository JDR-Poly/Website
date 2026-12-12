/**
 * Log in once as each account the suite needs, and save the resulting
 * cookies so specs can opt into a session with `test.use({ storageState })`
 * instead of going through the login form every time.
 * @format
 */

import { mkdirSync } from "node:fs";
import { test as setup, expect } from "@playwright/test";
import { authDir, authFile } from "./config";

const accounts = [
	{ role: "admin", email: "admin@localhost" },
	{ role: "member", email: "mage@example.com" },
] as const;

mkdirSync(authDir, { recursive: true });

for (const account of accounts) {
	setup(`authenticate as ${account.role}`, async ({ page }) => {
		await page.goto("/auth/login");
		await page.locator("#email").fill(account.email);
		await page.locator("#password").fill("password");
		await page.getByRole("button", { name: "Se connecter" }).click();

		await expect(page).toHaveURL("/");
		await page.context().storageState({ path: authFile(account.role) });
	});
}
