/**
 * Populate a development/test database with deterministic fixtures.
 *
 * Usage: npm run db:seed [-- --force]
 *
 * The database name must end in `_dev` or `_test` unless --force is passed.
 * NODE_ENV=production always refuses, --force or not.
 * @format
 */

import bcrypt from "bcrypt";
import pg from "pg";
import { admin, events, membershipCodes, settings, users } from "./seed/fixtures.mjs";

const force = process.argv.includes("--force");

function fail(message) {
	console.error(`seed: ${message}`);
	process.exit(1);
}

if (process.env.NODE_ENV === "production") {
	fail("refusing to run with NODE_ENV=production");
}

const dbName = process.env.DB_NAME || "postgres";
const client = new pg.Client({
	host: process.env.DB_IP || "127.0.0.1",
	port: parseInt(process.env.DB_PORT || "5432"),
	database: dbName,
	user: process.env.DB_USER || "postgres",
	password: process.env.DB_PASSWORD || "postgres",
});

await client.connect();

const {
	rows: [{ current_database: actualName }],
} = await client.query("SELECT current_database()");

if (!/(_dev|_test)$/.test(actualName) && !force) {
	await client.end();
	fail(
		`refusing to seed database "${actualName}": its name must end in _dev or _test. Pass --force to override.`,
	);
}

try {
	await client.query("BEGIN");

	// Events reference their author with NO ACTION, so they go first.
	const eventTitles = events.map((e) => e.title);
	await client.query("DELETE FROM events WHERE title = ANY($1)", [eventTitles]);

	const people = [admin, ...users];
	const emails = people.map((p) => p.email);
	await client.query("DELETE FROM users WHERE email = ANY($1)", [emails]);
	await client.query("DELETE FROM membership_code WHERE email = ANY($1)", [
		membershipCodes.map((c) => c.email),
	]);

	const ids = {};
	for (const person of people) {
		const password = await bcrypt.hash(person.password, 10);
		const res = await client.query(
			`INSERT INTO users (email, is_email_validated, name, password, role)
			 VALUES ($1, TRUE, $2, $3, $4)
			 RETURNING id`,
			[person.email, person.name, password, person.role],
		);
		ids[person.email] = res.rows[0].id;
	}

	for (const event of events) {
		await client.query(
			`INSERT INTO events
				(title, author, category, date, inscription, inscription_group,
				 inscription_limit, inscription_start, inscription_stop, description)
			 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
			[
				event.title,
				ids[admin.email],
				event.category,
				event.date,
				event.inscription,
				event.inscription_group,
				event.inscription_limit,
				event.inscription_start,
				event.inscription_stop,
				event.description,
			],
		);
	}

	for (const code of membershipCodes) {
		await client.query(
			`INSERT INTO membership_code (validation_token, email, period, year)
			 VALUES ($1, $2, $3, $4)`,
			[code.validation_token, code.email, code.period, code.year],
		);
	}

	for (const [key, value] of Object.entries(settings)) {
		await client.query(
			`INSERT INTO global_settings (key, value) VALUES ($1, $2)
			 ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
			[key, value],
		);
	}

	await client.query("COMMIT");

	console.log(`seed: populated "${actualName}"`);
	console.log(`seed: admin login: ${admin.email} / ${admin.password}`);
	console.log(`seed: users: ${users.map((u) => u.email).join(", ")}`);
	console.log(`seed: events: ${eventTitles.join(", ")}`);
} catch (err) {
	await client.query("ROLLBACK").catch(() => {});
	console.error(err);
	process.exitCode = 1;
} finally {
	await client.end();
}
