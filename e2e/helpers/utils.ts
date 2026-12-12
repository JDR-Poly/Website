/**
 * Shared helpers for the specs.
 * @format
 */

import type { Locator, Page } from "@playwright/test";
import { expect } from "@playwright/test";

/**
 * Wait until the client app has taken over the server-rendered page.
 *
 * Clicks on server-rendered controls are lost when Svelte has not hydrated
 * yet, and the dev server compiles route modules on demand. SvelteKit sets
 * this marker when its client runtime starts; hydration then imports the
 * route modules, so wait for the network to settle as well.
 */
export async function waitForHydration(page: Page) {
	await page.waitForFunction(() => "__SVELTEKIT_APP_VERSION__" in window);
}

/** Requests that never complete and must not block the idle check. */
function isLongLived(url: string): boolean {
	return url.startsWith("blob:") || url.startsWith("ws") || url.includes("challenges.cloudflare.com");
}

/** Navigate and wait until the client app has taken over. */
export async function goto(page: Page, path: string) {
	const pending = new Set<unknown>();

	const onRequest = (request: { url: () => string }) => {
		if (!isLongLived(request.url())) pending.add(request);
	};
	const onSettled = (request: unknown) => pending.delete(request);

	page.on("request", onRequest);
	page.on("requestfinished", onSettled);
	page.on("requestfailed", onSettled);

	try {
		const response = await page.goto(path);
		await waitForHydration(page);

		// Hydration is done once the route modules have been imported and the
		// app has been quiet for a moment.
		let quietTicks = 0;
		while (quietTicks < 3) {
			await page.waitForTimeout(100);
			quietTicks = pending.size === 0 ? quietTicks + 1 : 0;
		}

		return response;
	} finally {
		page.off("request", onRequest);
		page.off("requestfinished", onSettled);
		page.off("requestfailed", onSettled);
	}
}

/**
 * Click a control that swaps one form for another (a login/register toggle,
 * a "lost password" link) and wait for the new form. The click is retried
 * while the app hydrates, and the target is checked first so a successful
 * click is never applied twice.
 */
export async function clickUntilVisible(page: Page, trigger: Locator, target: Locator) {
	await expect(async () => {
		if ((await target.count()) === 0) await trigger.click();
		await expect(target).toBeVisible({ timeout: 1000 });
	}).toPass({ timeout: 15_000 });
}

/** Email unique to this test, so retries never collide with leftovers. */
export function uniqueEmail(prefix: string): string {
	const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
	return `${prefix}-${suffix}@example.com`;
}

/** Log in through the real login form. */
export async function login(page: Page, email: string, password = "password") {
	await goto(page, "/auth/login");
	await page.locator("#email").fill(email);
	await page.locator("#password").fill(password);
	await page.getByRole("button", { name: "Se connecter" }).click();
}

/** Format a date the way `date-picker-svelte` expects it. */
export function pickerFormat(date: Date): string {
	const pad = (value: number) => value.toString().padStart(2, "0");
	return (
		`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
		`${pad(date.getHours())}:${pad(date.getMinutes())}:00`
	);
}

/** YYYY-MM-DD of a date in the browser timezone used by the suite. */
export function zurichDate(date: Date): string {
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: "Europe/Zurich",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(date);
}

export function daysFromNow(days: number): Date {
	return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}
