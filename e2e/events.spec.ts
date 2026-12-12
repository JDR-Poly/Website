/** @format */

import { test, expect } from "./fixtures";
import { authFile } from "./config";
import { findEvent, findEventByTitle } from "./helpers/db";
import { daysFromNow, goto, pickerFormat, zurichDate } from "./helpers/utils";

test.describe("event creation guards", () => {
	test("sends anonymous visitors to the login page", async ({ page }) => {
		await goto(page, "/events/create");
		await expect(page).toHaveURL(/\/auth\/login$/);
	});

	test.describe("as a member", () => {
		test.use({ storageState: authFile("member") });

		test("sends members back to the event list", async ({ page }) => {
			await goto(page, "/events/create");
			await expect(page).toHaveURL(/\/events$/);
		});

		test("refuses to create an event through the API", async ({ page }) => {
			const response = await page.request.post("/api/events", { data: { title: "nope" } });
			expect(response.status()).toBe(403);
		});
	});
});

test.describe("as an admin", () => {
	test.use({ storageState: authFile("admin") });

	test("creates an event dated next year", async ({ page }) => {
		const title = `E2E Event ${Date.now()}`;
		// Midday keeps the calendar date stable across timezones.
		const date = daysFromNow(400);
		date.setHours(12, 0, 0, 0);

		await goto(page, "/events/create");
		await page.locator("#title").fill(title);
		await page.locator("#description").fill("Créé par la suite end-to-end.");
		await page.locator("#date").fill(pickerFormat(date));
		await page.locator("#date").press("Tab");

		const submit = page.getByRole("button", { name: "Créer l'événement" });
		await expect(submit).toBeEnabled();
		await submit.click();

		await expect(page).toHaveURL(/\/events\/\d+$/);
		await expect(page.getByRole("heading", { name: title })).toBeVisible();

		const stored = await findEventByTitle(title);
		expect(stored, "the event should be stored").toBeTruthy();
		// The old picker ceiling was December 31 of the current year, so a
		// next-year date was silently clamped back.
		expect(zurichDate(stored!.date)).toBe(zurichDate(date));
	});

	test("keeps the date of a past event when editing it", async ({ page }) => {
		const past = await findEventByTitle("Seed Event - Past");
		expect(past, "the seed fixtures should contain a past event").toBeTruthy();
		const original = past!.date.toISOString();

		await goto(page, `/events/${past!.id}`);
		await expect(page.getByRole("heading", { name: "Seed Event - Past" })).toBeVisible();

		await page.getByRole("button", { name: "Modifier l'événement" }).click();
		const dialog = page.getByRole("dialog");
		await expect(dialog.getByText("Editer l'événement")).toBeVisible();
		// The edit picker used to default to a 20-year window ending in the
		// current year, which rewrote old dates as soon as the dialog opened.
		await expect(dialog.locator("#date")).toHaveValue(new RegExp(`^${zurichDate(past!.date)}`));

		await dialog.getByRole("button", { name: "Modifier", exact: true }).click();
		await expect(dialog).toBeHidden();

		await expect
			.poll(async () => (await findEvent(past!.id))?.date.toISOString(), { timeout: 10_000 })
			.toBe(original);
	});

	test("gives the edit and delete buttons distinct labels", async ({ page }) => {
		const past = await findEventByTitle("Seed Event - Past");

		await goto(page, `/events/${past!.id}`);
		await expect(page.getByRole("button", { name: "Modifier l'événement" })).toBeVisible();
		await expect(
			page.getByRole("button", { name: `Supprimer l'événement ${past!.title}` }),
		).toBeVisible();
	});
});

test("the event read API is public but mutations are not", async ({ request }) => {
	const get = await request.get("/api/events/1");
	expect(get.status()).toBe(200);

	const post = await request.post("/api/events", { data: {} });
	expect(post.status()).toBe(401);

	const del = await request.delete("/api/events/1");
	expect(del.status()).toBe(401);
});
