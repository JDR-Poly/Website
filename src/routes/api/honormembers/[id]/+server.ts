/** @format */

import type { RequestHandler } from "./$types";
import { error } from "@sveltejs/kit";
import { db } from "#lib/server/postgresClient.js";
import { hasRolePermission, UserPermission } from "#lib/userPermissions.js";

/**
 * Delete a member of honor from the /docs/ page
 */
export const DELETE = (async ({ params, locals }) => {
	if (!locals.authenticated) throw error(401);
	if (!hasRolePermission(UserPermission.GRANT_ROLE_HONORARY_MEMBER, locals.user?.role))
		throw error(403, "User doesn't have the permission to do that");

	const honnor_member_id = params.id;

	return db
		.none(`DELETE FROM honor_members WHERE id = $1`, [honnor_member_id])
		.then(async () => {
			await resortItemOrder();
			return new Response();
		})
		.catch((err) => {
			throw error(500, err.message);
		});
}) satisfies RequestHandler;

/*
	Change the database so that all the books are in the correct item_order 
*/
async function resortItemOrder() {
	await db
		.any("SELECT id, item_order FROM honor_members")
		.then(async (res) => {
			res = res.sort((a: any, b: any) => (a.item_order >= b.item_order ? 1 : -1));
			let i = 0;
			const newOrder: [number, number][] = [];
			for (const value of res) {
				newOrder.push([value.id, i]);
				i++;
			}

			await db.tx((t) => {
				//Perform a list of SQL request
				const queries: Promise<null>[] = [];
				for (const value of newOrder) {
					queries.push(
						t.none(
							`UPDATE honor_members SET
						item_order = $2
						WHERE id = $1`,
							value,
						),
					);
				}
				return t.batch(queries); //Execute all the queries
			});
		})
		.catch((err) => {
			throw error(500, err.message);
		});
}
