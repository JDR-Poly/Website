/** @format */

import { test, expect } from "./fixtures";
import { authFile } from "./config";
import { createUser } from "./helpers/db";
import { goto, uniqueEmail } from "./helpers/utils";

test.describe("admin access control", () => {
	test("sends anonymous visitors to the login page", async ({ page }) => {
		await goto(page, "/admin/users");
		await expect(page).toHaveURL(/\/auth\/login$/);
	});

	test.describe("as a member", () => {
		test.use({ storageState: authFile("member") });

		test("returns 403 on the admin panel", async ({ page }) => {
			const response = await goto(page, "/admin/users");
			expect(response?.status()).toBe(403);
		});
	});
});

test.describe("admin users", () => {
	test.use({ storageState: authFile("admin") });

	test("translates every role", async ({ page }) => {
		await createUser({
			email: uniqueEmail("role-user"),
			name: "Simple User",
			role: "USER",
		});

		await goto(page, "/admin/users");
		const table = page.locator("table");

		await expect(table.getByText("Administrateur", { exact: true })).toBeVisible();
		await expect(table.getByText("Membre", { exact: true }).first()).toBeVisible();
		await expect(table.getByText("Membre d'honneur", { exact: true })).toBeVisible();
		await expect(table.getByText("Utilisateur", { exact: true })).toBeVisible();
		await expect(table.getByText("Erreur de rôle")).toHaveCount(0);
	});

	test("filters the table with the search form", async ({ page }) => {
		await goto(page, "/admin/users");
		const rows = page.locator("tbody tr");
		await expect(page.locator("table")).toContainText("Test Admin");

		await page.getByPlaceholder("Chercher un utilisateur").fill("Mage");
		await page.getByRole("button", { name: "Chercher" }).click();

		await expect(rows).toHaveCount(1);
		await expect(rows.first()).toContainText("Mage");
	});
});
