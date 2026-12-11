/**
 * Data inserted by `npm run db:seed`.
 *
 * Everything here is owned by the seed: the script deletes rows matching these
 * emails/titles before inserting them again, so it is safe to re-run.
 * @format
 */

const admin = {
	email: process.env.SEED_ADMIN_EMAIL || "admin@localhost",
	password: process.env.SEED_ADMIN_PASSWORD || "password",
	name: "Test Admin",
	role: "ADMIN",
};

const users = [
	{
		email: "mage@example.com",
		name: "Mage",
		role: "MEMBER",
		password: "password",
	},
	{
		email: "warrior@example.com",
		name: "Warrior",
		role: "MEMBER",
		password: "password",
	},
	{
		email: "cleric@example.com",
		name: "Cleric",
		role: "MEMBER",
		password: "password",
	},
	{
		email: "rogue@example.com",
		name: "Rogue",
		role: "HONORARY_MEMBER",
		password: "password",
	},
];

// Dates are relative to the seeding day so the fixtures never turn stale:
// a past event stays past, a future event stays in the future, and the
// inscription window of the future event is actually open.
function inDays(days) {
	return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

const events = [
	{
		title: "Seed Event - Past",
		category: "Soirée",
		date: inDays(-730),
		description: "A past event, filtered out of the public event list.",
		inscription: false,
		inscription_group: "USER",
		inscription_limit: null,
		inscription_start: null,
		inscription_stop: null,
	},
	{
		title: "Seed Event - Future",
		category: "Soirée",
		date: inDays(30),
		description: "A future event with an open inscription window.",
		inscription: true,
		inscription_group: "MEMBER",
		inscription_limit: 20,
		inscription_start: inDays(20),
		inscription_stop: inDays(29),
	},
	{
		title: "Seed Event - Next Year",
		category: "Campagne",
		date: inDays(400),
		description: "Exercises the date picker across a year boundary.",
		inscription: false,
		inscription_group: "USER",
		inscription_limit: null,
		inscription_start: null,
		inscription_stop: null,
	},
];

// Membership years start in August, so the academic year that contains the
// seeding day is the calendar year until July and the previous one after.
const academicYear = new Date().getMonth() >= 7 ? new Date().getFullYear() : new Date().getFullYear() - 1;

const membershipCodes = [
	{
		email: "seed-code@example.com",
		// Fixed so the code can be reused by tests; generated codes are UUIDs.
		validation_token: "seed-validation-token",
		// A full year, so the code stays redeemable whatever the season.
		period: "all",
		year: academicYear,
	},
];

const settings = {
	gsheet_id: "",
	gsheet_sync_enabled: "false",
	code_validity_days: "14",
	discord_link: "",
	telegram_link: "",
	instagram_link: "",
};

export { admin, users, events, membershipCodes, settings };
