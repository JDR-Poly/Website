/**
 * Drop the test database once the run is over. Set E2E_KEEP_DB=1 to keep it
 * around for inspection.
 * @format
 */

import pg from "pg";
import { db, keepDatabase, maintenanceDb } from "./config";

export default async function globalTeardown() {
	if (keepDatabase) {
		console.log(`e2e: keeping database "${db.database}" (E2E_KEEP_DB=1)`);
		return;
	}

	const admin = new pg.Client({ ...db, database: maintenanceDb });
	await admin.connect();
	await admin.query(`DROP DATABASE IF EXISTS "${db.database}" WITH (FORCE)`);
	await admin.end();
}
