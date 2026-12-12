/** @format */

import type { APIRequestContext, Page } from "@playwright/test";
import { test, expect } from "./fixtures";
import { authFile } from "./config";
import {
	academicYear,
	backdateCode,
	computedRole,
	countMembershipCodes,
	createUser,
	findCode,
	findCodeByEmail,
	findUser,
	validateEmail,
} from "./helpers/db";
import { clickUntilVisible, goto, login, uniqueEmail } from "./helpers/utils";

/** Create a code through the API, as the admin. */
async function createCode(request: APIRequestContext, email: string) {
	return request.post("/api/codes", {
		data: { email, semesters: "all", year: academicYear() },
	});
}

async function codeTokenFor(email: string): Promise<string> {
	const code = await findCodeByEmail(email);
	expect(code, `a membership code should exist for ${email}`).toBeTruthy();
	return code!.validation_token;
}

/** Fill the "new code" dialog of the admin page. */
async function createCodeThroughUi(page: Page, email: string) {
	await goto(page, "/admin/codes");
	await page.getByRole("button", { name: "Envoyez un code membre" }).click();
	const dialog = page.getByRole("dialog");
	await dialog.locator("#email").fill(email);
	await dialog.getByRole("button", { name: "Créer", exact: true }).click();
}

async function loginWithCode(page: Page, token: string, email: string) {
	await goto(page, `/auth/login?code=${encodeURIComponent(token)}`);
	await page.locator("#email").fill(email);
	await page.locator("#password").fill("password");
	await page.getByRole("button", { name: "Se connecter" }).click();
}

async function registerWithCode(page: Page, token: string, email: string) {
	await goto(page, `/auth/login?code=${encodeURIComponent(token)}`);
	await clickUntilVisible(
		page,
		page.getByRole("button", { name: "S'inscrire" }),
		page.locator("#lastname"),
	);
	// The display name is unique per user, so reuse the (unique) local part.
	await page.locator("#email").fill(email);
	await page.locator("#lastname").fill(email.split("@")[0]);
	await page.locator("#firstname").fill("Test");
	await page.locator("#password").fill("password");
	await page.getByRole("button", { name: "S'inscrire" }).click();
}

test.describe("admin codes", () => {
	test.use({ storageState: authFile("admin") });

	test("sends a code to an email without an account", async ({ page }) => {
		const email = uniqueEmail("code-new");

		await createCodeThroughUi(page, email);

		await expect(page.locator(".alert.info")).toContainText("Code envoyé avec succès!");
		await expect(page.locator("tbody tr").filter({ hasText: email })).toBeVisible();

		const code = await findCodeByEmail(email);
		expect(code, "the code should be stored").toBeTruthy();
		expect(code!.validation_token).toMatch(/^[0-9a-f-]{36}$/);
		expect(await findUser(email)).toBeUndefined();
	});

	test("grants membership directly to an existing account", async ({ page }) => {
		const email = uniqueEmail("code-existing");
		await createUser({ email, role: "USER" });

		await createCodeThroughUi(page, email);

		await expect(page.locator(".alert.info")).toContainText("Statut membre octroyé directement!");
		expect(await computedRole(email)).toBe("MEMBER");
		expect(await countMembershipCodes(email)).toBe(0);
	});

	test("refuses a code for an account that is already a member", async ({ page }) => {
		const email = uniqueEmail("code-member");
		await createUser({ email, role: "USER" });
		expect((await createCode(page.request, email)).status()).toBe(200);

		await createCodeThroughUi(page, email);

		await expect(page.locator(".alert.error")).toContainText("Erreur: Ce mail est déjà membre");
	});

	test("resends a code without changing its token", async ({ page }) => {
		const email = uniqueEmail("code-resend");
		expect((await createCode(page.request, email)).status()).toBe(201);
		const code = await findCodeByEmail(email);
		await backdateCode(code!.id, 5);
		const backdated = await findCode(code!.id);

		await goto(page, "/admin/codes");
		await page
			.locator("tbody tr")
			.filter({ hasText: email })
			.getByRole("button", { name: "Renvoyer" })
			.click();
		await expect(page.locator(".alert.info")).toContainText("Code renvoyé avec succès!");

		const refreshed = await findCode(code!.id);
		expect(refreshed!.validation_token).toBe(code!.validation_token);
		expect(refreshed!.email_sent.getTime()).toBeGreaterThan(backdated!.email_sent.getTime());
	});

	test("deletes a code from the table", async ({ page }) => {
		const email = uniqueEmail("code-delete");
		expect((await createCode(page.request, email)).status()).toBe(201);
		const code = await findCodeByEmail(email);

		await goto(page, "/admin/codes");
		await page
			.locator("tbody tr")
			.filter({ hasText: email })
			.getByRole("button", { name: "Supprimer" })
			.click();
		await expect(page.locator(".alert.info")).toContainText("Code supprimé avec succès!");

		expect(await findCode(code!.id)).toBeUndefined();
	});
});

test.describe("redeeming a code", () => {
	test("redeems a code while registering", async ({ page, adminApi }) => {
		const email = uniqueEmail("code-register");
		expect((await createCode(adminApi, email)).status()).toBe(201);
		const token = await codeTokenFor(email);

		await registerWithCode(page, token, email);

		await expect(page).toHaveURL("/");
		await expect(page.locator(".alert.info")).toContainText("Code membre validé !");
		expect(await computedRole(email)).toBe("MEMBER");
		expect(await findCodeByEmail(email)).toBeUndefined();
	});

	test("redeems a code while logging in, and rejects a replay", async ({ page, adminApi }) => {
		const email = uniqueEmail("code-login");
		expect((await createCode(adminApi, email)).status()).toBe(201);
		const token = await codeTokenFor(email);
		await createUser({ email, role: "USER" });

		await loginWithCode(page, token, email);
		await expect(page).toHaveURL("/");
		await expect(page.locator(".alert.info")).toContainText("Code membre validé !");
		expect(await computedRole(email)).toBe("MEMBER");
		expect(await findCodeByEmail(email)).toBeUndefined();

		await goto(page, `/?code=${token}`);
		await expect(page.locator(".alert.error")).toContainText("Erreur validation, code invalide");
	});

	test("redeems a code issued to a different email (codes are transferable)", async ({
		page,
		adminApi,
	}) => {
		const codeOwner = uniqueEmail("code-target");
		const redeemer = uniqueEmail("code-other");
		// Deliberate: a member can buy a membership for someone who uses
		// another address for their account, so the token is not tied to it.
		expect((await createCode(adminApi, codeOwner)).status()).toBe(201);
		const token = await codeTokenFor(codeOwner);
		await createUser({ email: redeemer, role: "USER" });

		await loginWithCode(page, token, redeemer);

		await expect(page.locator(".alert.info")).toContainText("Code membre validé !");
		expect(await computedRole(redeemer)).toBe("MEMBER");
		expect(await findUser(codeOwner)).toBeUndefined();
		expect(await findCodeByEmail(codeOwner)).toBeUndefined();
	});

	test.describe("as a logged-in member", () => {
		test.use({ storageState: authFile("member") });

		test("rejects an unknown token", async ({ page }) => {
			await goto(page, "/?code=not-a-real-token");
			await expect(page.locator(".alert.error")).toContainText("Erreur validation, code invalide");
		});
	});

	test.describe("as a freshly logged-in user", () => {
		test("redeems a code from the email link", async ({ page, adminApi }) => {
			const email = uniqueEmail("code-link-user");
			await createUser({ email, role: "USER" });
			// Codes are transferable, so the mail can name another address.
			const codeEmail = uniqueEmail("code-link");
			expect((await createCode(adminApi, codeEmail)).status()).toBe(201);
			const token = await codeTokenFor(codeEmail);

			await login(page, email);
			await expect(page).toHaveURL("/");

			// Clicking the mail link while validated: the login page bounces
			// straight to the home page, which consumes the code.
			await goto(page, `/auth/login?code=${encodeURIComponent(token)}`);

			await expect(page).toHaveURL("/");
			await expect(page.locator(".alert.info")).toContainText("Code membre validé !");
			expect(await findCodeByEmail(codeEmail)).toBeUndefined();
		});

		test("rejects a token that is already consumed", async ({ page, adminApi }) => {
			const email = uniqueEmail("code-replay-user");
			await createUser({ email, role: "USER" });
			const codeEmail = uniqueEmail("code-replay");
			expect((await createCode(adminApi, codeEmail)).status()).toBe(201);
			const token = await codeTokenFor(codeEmail);

			await login(page, email);
			await expect(page).toHaveURL("/");

			await goto(page, `/?code=${token}`);
			await expect(page.locator(".alert.info")).toContainText("Code membre validé !");

			await goto(page, `/?code=${token}`);
			await expect(page.locator(".alert.error")).toContainText("Erreur validation, code invalide");
		});
	});

	test("keeps an unused code when the account is not validated", async ({ page, adminApi }) => {
		const codeEmail = uniqueEmail("code-unvalidated");
		expect((await createCode(adminApi, codeEmail)).status()).toBe(201);
		const token = await codeTokenFor(codeEmail);

		const email = uniqueEmail("unvalidated-code-user");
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
		expect((await findUser(email))?.is_email_validated).toBe(false);

		// Current behaviour: the login page sends unvalidated accounts to the
		// validation screen and the code is not consumed.
		await goto(page, `/auth/login?code=${encodeURIComponent(token)}`);
		await expect(page).toHaveURL(/\/auth\/validate-email$/);
		expect(await findCodeByEmail(codeEmail)).toBeTruthy();

		// Once validated, the same link still works.
		await validateEmail(email);
		await goto(page, `/auth/login?code=${encodeURIComponent(token)}`);
		await expect(page.locator(".alert.info")).toContainText("Code membre validé !");
		expect(await findCodeByEmail(codeEmail)).toBeUndefined();
	});

	test("reports a second code as an already-member error and keeps it", async ({ page, adminApi }) => {
		const email = uniqueEmail("code-two");
		expect((await createCode(adminApi, email)).status()).toBe(201);
		expect((await createCode(adminApi, email)).status()).toBe(201);
		const allCodes = await findCodeByEmail(email);
		expect(allCodes).toBeTruthy();

		// Redeem the most recent code while registering, then try the older one.
		await registerWithCode(page, allCodes!.validation_token, email);
		await expect(page.locator(".alert.info")).toContainText("Code membre validé !");
		expect(await countMembershipCodes(email)).toBe(1);

		const remaining = await findCodeByEmail(email);
		expect(remaining).toBeTruthy();
		await goto(page, `/?code=${remaining!.validation_token}`);
		await expect(page.locator(".alert.warning")).toContainText("Vous êtes déjà membre");
		expect(await countMembershipCodes(email)).toBe(1);
	});
});

test.describe("code expiry", () => {
	test("accepts a 13-day-old code", async ({ page, adminApi }) => {
		const email = uniqueEmail("code-fresh");
		expect((await createCode(adminApi, email)).status()).toBe(201);
		const code = await findCodeByEmail(email);
		await backdateCode(code!.id, 13);
		await createUser({ email, role: "USER" });

		await loginWithCode(page, code!.validation_token, email);

		await expect(page.locator(".alert.info")).toContainText("Code membre validé !");
		expect(await computedRole(email)).toBe("MEMBER");
	});

	test("rejects a 15-day-old code and leaves it for the nightly cleanup", async ({ page, adminApi }) => {
		const email = uniqueEmail("code-stale");
		expect((await createCode(adminApi, email)).status()).toBe(201);
		const code = await findCodeByEmail(email);
		await backdateCode(code!.id, 15);
		await createUser({ email, role: "USER" });

		await loginWithCode(page, code!.validation_token, email);

		await expect(page.locator(".alert.error")).toContainText("Erreur validation, code invalide");
		expect(await computedRole(email)).toBe("USER");
		expect(await findCode(code!.id)).toBeTruthy();
	});
});

test("the code API requires an admin", async ({ request }) => {
	for (const [method, path] of [
		["get", "/api/codes"],
		["post", "/api/codes"],
		["delete", "/api/codes"],
		["post", "/api/codes/validate"],
		["post", "/api/codes/resend"],
	] as const) {
		const response = await request[method](path, { data: {} });
		expect(response.status(), `${method} ${path}`).toBe(401);
	}
});

test.describe("the code API as a member", () => {
	test.use({ storageState: authFile("member") });

	test("refuses the admin endpoints but allows validation", async ({ page }) => {
		for (const [method, path] of [
			["get", "/api/codes"],
			["post", "/api/codes"],
			["delete", "/api/codes"],
			["post", "/api/codes/resend"],
		] as const) {
			const response = await page.request[method](path, { data: {} });
			expect(response.status(), `${method} ${path}`).toBe(403);
		}

		const missingCode = await page.request.post("/api/codes/validate", { data: {} });
		expect(missingCode.status()).toBe(400);
	});
});

test.describe("the code API as an admin", () => {
	test.use({ storageState: authFile("admin") });

	test("validates its input", async ({ page }) => {
		const missingFields = await page.request.post("/api/codes", {
			data: { email: "someone@example.com" },
		});
		expect(missingFields.status()).toBe(400);

		const badPeriod = await page.request.post("/api/codes", {
			data: { email: "someone@example.com", semesters: "summer", year: academicYear() },
		});
		expect(badPeriod.status()).toBe(400);

		const deleteWithoutId = await page.request.delete("/api/codes", { data: {} });
		expect(deleteWithoutId.status()).toBe(400);

		const resendUnknown = await page.request.post("/api/codes/resend", {
			data: { id: 999_999 },
		});
		expect(resendUnknown.status()).toBe(404);
	});
});
