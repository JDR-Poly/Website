/** @format */

import { test, expect } from "./fixtures";
import { authFile } from "./config";
import { findUser } from "./helpers/db";
import { goto, clickUntilVisible, login, uniqueEmail } from "./helpers/utils";

test.describe("login", () => {
	test("rejects a wrong password", async ({ page }) => {
		await login(page, "admin@localhost", "not-the-password");

		await expect(page.locator(".alert.warning")).toContainText("Mail ou mot de passe invalide");
		await expect(page).toHaveURL(/\/auth\/login$/);
	});

	test("accepts the seeded admin and lands on the home page", async ({ page }) => {
		await login(page, "admin@localhost");

		await expect(page).toHaveURL("/");
		await expect(page.getByRole("heading", { name: "JDR-Poly", exact: true })).toBeVisible();
		await expect(page.locator(".drop-btn").filter({ hasText: "Test Admin" })).toBeVisible();
	});
});

test.describe("logout", () => {
	test.use({ storageState: authFile("admin") });

	test("clears the session", async ({ page }) => {
		await goto(page, "/");
		const userMenu = page.locator(".drop-btn").filter({ hasText: "Test Admin" });
		await userMenu.hover();
		await page.getByRole("button", { name: "Déconnexion" }).click();

		await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible();
		await goto(page, "/admin/users");
		await expect(page).toHaveURL(/\/auth\/login$/);
	});
});

test.describe("registration", () => {
	test("creates an unvalidated account and a session", async ({ page }) => {
		const email = uniqueEmail("register");

		await goto(page, "/auth/login");
		await clickUntilVisible(
			page,
			page.getByRole("button", { name: "S'inscrire" }),
			page.locator("#lastname"),
		);
		await page.locator("#email").fill(email);
		await page.locator("#lastname").fill(email.split("@")[0]);
		await page.locator("#firstname").fill("Test");
		await page.locator("#password").fill("password");
		await page.getByRole("button", { name: "S'inscrire" }).click();

		await expect(page).toHaveURL("/");
		await expect(
			page.locator(".drop-btn").filter({ hasText: `${email.split("@")[0]} Test` }),
		).toBeVisible();

		const user = await findUser(email);
		expect(user?.is_email_validated).toBe(false);

		// An unvalidated account is sent to the validation page, not the login form.
		await goto(page, "/auth/login");
		await expect(page).toHaveURL(/\/auth\/validate-email$/);
		await expect(page.getByRole("heading", { name: "En attente de validation du mail" })).toBeVisible();
	});

	test("refuses an email that is already used", async ({ page }) => {
		await goto(page, "/auth/login");
		await clickUntilVisible(
			page,
			page.getByRole("button", { name: "S'inscrire" }),
			page.locator("#lastname"),
		);
		await page.locator("#email").fill("mage@example.com");
		await page.locator("#lastname").fill("Autre");
		await page.locator("#firstname").fill("Mage");
		await page.locator("#password").fill("password");
		await page.getByRole("button", { name: "S'inscrire" }).click();

		await expect(page.locator(".alert.warning")).toContainText("Cet utilisateur existe déjà.");
		await expect(page).toHaveURL(/\/auth\/login$/);
	});
});

test("the password reset form can be opened and used", async ({ page }) => {
	await goto(page, "/auth/login");
	const lostPasswordButton = page.getByRole("button", {
		name: "Demander un nouveau mot de passe",
	});
	await clickUntilVisible(
		page,
		page.getByRole("link", { name: "Mot de passe perdu ?" }),
		lostPasswordButton,
	);

	await expect(lostPasswordButton).toBeVisible();

	// MAIL_DISABLED makes the server pretend the mail was sent.
	await page.locator("#email").fill("admin@localhost");
	await lostPasswordButton.click();

	await expect(page.locator(".alert.info")).toContainText("Un mail a été envoyé.");
	await expect(page.getByRole("button", { name: "Se connecter" })).toBeVisible();
});
