/**
 * Small PostgreSQL helpers for the specs.
 *
 * Everything the UI cannot or should not expose (a membership token, the
 * exact stored date, the computed role) is read straight from the test
 * database. Each call opens its own connection: the suite is small and
 * workers: 1, so a pool would only add cleanup work.
 * @format
 */

import { hash } from "bcrypt";
import pg from "pg";
import { db } from "../config";

export type TestUser = {
	id: number;
	email: string;
	name: string;
	role: string;
	is_email_validated: boolean;
};

export type MembershipCode = {
	id: number;
	email: string;
	period: "autumn" | "spring" | "all";
	year: number;
	validation_token: string;
	email_sent: Date;
};

export type StoredEvent = {
	id: number;
	title: string;
	category: string;
	date: Date;
	description: string | null;
};

async function query<T extends pg.QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
	const client = new pg.Client(db);
	await client.connect();
	try {
		const result = await client.query<T>(sql, params);
		return result.rows;
	} finally {
		await client.end();
	}
}

async function row<T extends pg.QueryResultRow>(sql: string, params: unknown[] = []): Promise<T | undefined> {
	return (await query<T>(sql, params))[0];
}

/** Academic year whose membership covers the current date. */
export function academicYear(now = new Date()): number {
	return now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
}

export async function createUser({
	email,
	name = email.split("@")[0],
	role = "USER",
	validated = true,
	password = "password",
}: {
	email: string;
	name?: string;
	role?: string;
	validated?: boolean;
	password?: string;
}): Promise<TestUser> {
	const hashed = await hash(password, 4); // cost is irrelevant for the suite
	const user = await row<TestUser>(
		`INSERT INTO users (email, name, password, role, is_email_validated)
		 VALUES ($1, $2, $3, $4, $5)
		 RETURNING id, email, name, role, is_email_validated`,
		[email, name, hashed, role, validated],
	);
	if (!user) throw new Error(`could not create user ${email}`);
	return user;
}

export async function findUser(email: string): Promise<TestUser | undefined> {
	return row<TestUser>(`SELECT id, email, name, role, is_email_validated FROM users WHERE email = $1`, [
		email,
	]);
}

/** Role computed by the database view, including memberships from codes. */
export async function computedRole(email: string): Promise<string | undefined> {
	return (await row<{ role: string }>(`SELECT role FROM users_memberships_view WHERE email = $1`, [email]))
		?.role;
}

export async function validateEmail(email: string) {
	await query(`UPDATE users SET is_email_validated = TRUE WHERE email = $1`, [email]);
}

export async function findEventByTitle(title: string): Promise<StoredEvent | undefined> {
	return row<StoredEvent>(
		`SELECT id, title, category, date, description FROM events WHERE title = $1 ORDER BY id DESC`,
		[title],
	);
}

export async function findEvent(id: number): Promise<StoredEvent | undefined> {
	return row<StoredEvent>(`SELECT id, title, category, date, description FROM events WHERE id = $1`, [id]);
}

export async function findCodeByEmail(email: string): Promise<MembershipCode | undefined> {
	return row<MembershipCode>(
		`SELECT id, email, period, year, validation_token, email_sent
		 FROM membership_code WHERE email = $1 ORDER BY id DESC`,
		[email],
	);
}

export async function findCode(id: number): Promise<MembershipCode | undefined> {
	return row<MembershipCode>(
		`SELECT id, email, period, year, validation_token, email_sent
		 FROM membership_code WHERE id = $1`,
		[id],
	);
}

/** Pretend the code was sent `days` days ago. */
export async function backdateCode(id: number, days: number) {
	await query(
		`UPDATE membership_code
		 SET email_sent = NOW() - ($2 * INTERVAL '1 DAY')
		 WHERE id = $1`,
		[id, days],
	);
}

export async function countMembershipCodes(email: string): Promise<number> {
	const result = await row<{ count: string }>(
		`SELECT COUNT(*)::text AS count FROM membership_code WHERE email = $1`,
		[email],
	);
	return Number(result?.count ?? 0);
}
