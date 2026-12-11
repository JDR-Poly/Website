/** @format */

import { defineConfig, devices } from "@playwright/test";
import { baseURL, port, serverEnv } from "./e2e/config";

export default defineConfig({
	testDir: "e2e",
	// The specs share one database, so they must not run concurrently.
	fullyParallel: false,
	workers: 1,
	retries: process.env.CI ? 1 : 0,
	forbidOnly: !!process.env.CI,
	timeout: 60_000,
	expect: { timeout: 10_000 },
	reporter: process.env.CI
		? [["github"], ["html", { open: "never" }]]
		: [["list"], ["html", { open: "never" }]],
	globalSetup: "./e2e/global-setup.ts",
	globalTeardown: "./e2e/global-teardown.ts",
	use: {
		baseURL,
		// Date assertions depend on both: the app renders dates for
		// Europe/Paris and the picker formats them in the browser timezone.
		locale: "fr-CH",
		timezoneId: "Europe/Zurich",
		trace: "on-first-retry",
		screenshot: "only-on-failure",
	},
	projects: [
		{
			name: "setup",
			testMatch: /auth\.setup\.ts/,
		},
		{
			name: "chromium",
			// Keep the navbar in its desktop layout (it collapses below 1300px).
			use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
			dependencies: ["setup"],
		},
	],
	webServer: {
		// Dev server, not a production build: registration only verifies
		// Cloudflare Turnstile when `import.meta.env.PROD`, so a build would
		// make the suite depend on an external service.
		command: `npm run dev -- --port ${port} --strictPort`,
		url: baseURL,
		reuseExistingServer: false,
		timeout: 120_000,
		env: serverEnv,
	},
});
