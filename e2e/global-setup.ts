/**
 * Recreate the test database from scratch before every run: drop it, create
 * it, then let the regular migrator and seed script populate it. Anything the
 * suite does is therefore thrown away at the next run.
 * @format
 */

import { execFileSync } from "node:child_process";
import pg from "pg";
import { db, maintenanceDb } from "./config";

function npm(args: string[], env: NodeJS.ProcessEnv) {
	execFileSync(process.platform === "win32" ? "npm.cmd" : "npm", args, {
		env,
		stdio: "inherit",
	});
}

export default async function globalSetup() {
	const admin = new pg.Client({ ...db, database: maintenanceDb });

	try {
		await admin.connect();
	} catch (err) {
		throw new Error(
			`Cannot reach PostgreSQL at ${db.host}:${db.port}. ` +
				"Start it with `make db` (or `npm run db:up`) and try again.",
			{ cause: err },
		);
	}

	await admin.query(`DROP DATABASE IF EXISTS "${db.database}" WITH (FORCE)`);
	await admin.query(`CREATE DATABASE "${db.database}"`);
	await admin.end();

	const env = { ...process.env, DB_NAME: db.database, MAIL_DISABLED: "true" };
	npm(["run", "db:migrate"], env);
	npm(["run", "db:seed"], env);
}
