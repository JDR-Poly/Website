/** @format */

import { error, json } from "@sveltejs/kit";
import { db } from "#lib/server/postgresClient.js";
import { hasRolePermission, UserPermission } from "#lib/userPermissions.js";
import type { RequestHandler } from "./$types";

/**
 * Search a certain number of userwhere user/mail matches
 * text (with an index) by id decreasing
 * @param {number} url.searchParams.number how many users to look for (default all)
 * @param {number} url.searchParams.index index from which to start returning users from
 * @param {string} url.searchParams.searchText name to look for
 * @param {undefined | 'asc' | 'desc'} url.searchParams.sort sort order of id (default to desc)
 * @return {User[]} users found
 */

export const GET = (async ({ url, locals }) => {
	if (!locals.authenticated) throw error(401);
	if (!hasRolePermission(UserPermission.SEE_USERS_PROFILE, locals.user?.role)) throw error(403);

	const number = parseInt(url.searchParams.get("number") || "null") || null;
	const index = parseInt(url.searchParams.get("index") || "0") || 0;
	const searchText =
		url.searchParams.get("searchText") != undefined
			? "%" + (url.searchParams.get("searchText") || "") + "%"
			: "%";
	const mailSQLText =
		locals.authenticated && hasRolePermission(UserPermission.SEE_MAIL, locals.user?.role)
			? "email, "
			: "";
	const sortSQL = url.searchParams.get("sort") != "asc" ? "DESC" : "ASC";
	return db
		.any(
			`SELECT id, ${mailSQLText}name, role 
		FROM users_memberships_view WHERE name ~~* $1 OR email ~~* $1
		ORDER BY id ${sortSQL}
		LIMIT $2 OFFSET $3;`,
			[searchText, number, index],
		)
		.then((res) => {
			return json(res);
		})
		.catch((err) => {
			throw error(500, err.message);
		});
}) satisfies RequestHandler;
