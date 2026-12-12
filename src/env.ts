/** @format */

// Declares every environment variable the app reads, see:
// https://svelte.dev/docs/kit/environment-variables
import { defineEnvVars } from "@sveltejs/kit/env";

/**
 * SvelteKit 3 reports missing variables that have no validator, at build time
 * too. Several integrations (mail, gsheets, discord) are disabled by leaving
 * their variables unset, so those stay optional and resolve to `undefined`.
 * Only the static values in `build.env` are needed to build the image.
 */
const optional = (value: string | undefined) => value;

export const variables = defineEnvVars({
	// Inlined at build time, so a missing value is a build error.
	PUBLIC_WEBSITE_VERSION: { public: true, static: true },
	PUBLIC_TURNSTILE_KEY: { public: true, static: true },

	PUBLIC_DISCORD_CLIENT_ID: { public: true, schema: optional },
	PUBLIC_DISCORD_REDIRECT_URI: { public: true, schema: optional },

	DB_IP: { schema: optional },
	DB_PORT: { schema: optional },
	DB_NAME: { schema: optional },
	DB_USER: { schema: optional },
	DB_PASSWORD: { schema: optional },

	MAIL_HOST: { schema: optional },
	MAIL_PORT: { schema: optional },
	MAIL_USER: { schema: optional },
	MAIL_PASSWORD: { schema: optional },

	DISCORD_CLIENT_SECRET: { schema: optional },
	TURNSTILE_SECRET: { schema: optional },

	GSHEETS_EMAIL: { schema: optional },
	GSHEETS_KEY: { schema: optional },
});
