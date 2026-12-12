/**
 * Test object used by every spec.
 *
 * The extra `pageErrors` fixture makes any uncaught exception on the page
 * fail the test. This is the class of bug (a `ReferenceError` in a form
 * submit handler, a broken Svelte 5 rune) the suite is meant to catch: the
 * page still renders, so a plain assertion would pass.
 * @format
 */

import { test as base, expect, request as playwrightRequest } from "@playwright/test";
import type { APIRequestContext } from "@playwright/test";
import { authFile, baseURL } from "./config";

type Fixtures = {
	pageErrors: string[];
	/** API context authenticated as the seeded admin, for setting up data. */
	adminApi: APIRequestContext;
};

export const test = base.extend<Fixtures>({
	// eslint-disable-next-line no-empty-pattern -- Playwright requires a fixture pattern.
	adminApi: async ({}, use) => {
		const context = await playwrightRequest.newContext({
			baseURL,
			storageState: authFile("admin"),
		});
		await use(context);
		await context.dispose();
	},
	pageErrors: [
		async ({ page }, use, testInfo) => {
			const pageErrors: string[] = [];
			const consoleErrors: string[] = [];

			page.on("pageerror", (error) => pageErrors.push(error.message));
			page.on("console", (message) => {
				if (message.type() === "error") consoleErrors.push(message.text());
			});

			await use(pageErrors);

			// Console noise (failed requests, third-party scripts) is useful
			// context when a test fails, but too environment-dependent to fail on.
			if (consoleErrors.length > 0) {
				await testInfo.attach("console-errors", {
					body: consoleErrors.join("\n"),
					contentType: "text/plain",
				});
			}

			expect(pageErrors, `the page threw uncaught exceptions:\n${pageErrors.join("\n")}`).toEqual([]);
		},
		{ auto: true },
	],
});

export { expect };
