/** @format */

import { test, expect } from "./fixtures";
import { findEventByTitle } from "./helpers/db";

test("home page renders the hero and the upcoming events", async ({ page }) => {
	const response = await page.goto("/");
	expect(response?.status()).toBe(200);
	await expect(page).toHaveTitle("Accueil | JDR-Poly");
	await expect(page.getByRole("heading", { name: "JDR-Poly", exact: true, level: 2 })).toBeVisible();
	await expect(page.getByRole("heading", { name: "Seed Event - Future" })).toBeVisible();
});

test("the events list hides past events", async ({ page }) => {
	const past = await findEventByTitle("Seed Event - Past");
	expect(past, "the seed fixtures should contain a past event").toBeTruthy();

	await page.goto("/events");
	await expect(page.getByRole("heading", { name: "Seed Event - Future" })).toBeVisible();
	await expect(page.getByRole("heading", { name: "Seed Event - Next Year" })).toBeVisible();
	await expect(page.getByRole("heading", { name: "Seed Event - Past" })).toHaveCount(0);
});

test("the informational pages render", async ({ page }) => {
	for (const path of ["/infos/docs", "/infos/faq", "/infos/plan", "/infos/services"]) {
		const response = await page.goto(path);
		expect(response?.status(), path).toBe(200);
		await expect(page.locator("main"), path).toBeVisible();
	}
});

test("the API exposes the website version", async ({ request }) => {
	const response = await request.get("/api/version");
	expect(response.status()).toBe(200);
	expect(await response.json()).toEqual(expect.any(String));
});

test("unknown routes render a 404", async ({ page }) => {
	const response = await page.goto("/this-route-does-not-exist");
	expect(response?.status()).toBe(404);
	await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
});

test.describe("mobile", () => {
	test.use({ viewport: { width: 375, height: 667 } });

	test("the home and login pages render on a phone", async ({ page }) => {
		await page.goto("/");
		await expect(page.locator("main")).toBeVisible();

		await page.goto("/auth/login");
		await expect(page.locator("#email")).toBeVisible();
		await expect(page.locator("#password")).toBeVisible();
	});
});
