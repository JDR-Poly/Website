/**
 * Configuration shared by the Playwright config, the global setup and the
 * specs. `.env` provides the local database credentials; real environment
 * variables always win so a run can be pointed at another database.
 * @format
 */

import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env", quiet: true });

const databaseName = process.env.E2E_DB_NAME ?? "jdrpoly_test";

// The seed script refuses to touch anything but a *_dev or *_test database,
// and the suite drops and recreates it, so only ever accept a test database.
if (!/^[a-z][a-z0-9_]*_test$/.test(databaseName)) {
	throw new Error(`E2E_DB_NAME must be a lowercase name ending in _test, got "${databaseName}"`);
}

export const db = {
	host: process.env.DB_IP ?? "127.0.0.1",
	port: Number(process.env.DB_PORT ?? "5432"),
	user: process.env.DB_USER ?? "postgres",
	password: process.env.DB_PASSWORD ?? "postgres",
	database: databaseName,
};

/** Database used to create and drop the test database. */
export const maintenanceDb = "postgres";

export const port = Number(process.env.E2E_PORT ?? "4173");
export const baseURL = `http://localhost:${port}`;

/** Keep the test database after the run for debugging. */
export const keepDatabase = process.env.E2E_KEEP_DB === "1";

/** Directory holding the saved browser sessions. */
export const authDir = "e2e/.auth";

export function authFile(role: "admin" | "member"): string {
	return `${authDir}/${role}.json`;
}

/** Environment given to the dev server under test. */
export const serverEnv = {
	DB_NAME: databaseName,
	MAIL_DISABLED: "true",
};
