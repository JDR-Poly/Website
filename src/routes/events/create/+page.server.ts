/** @format */

import { hasRolePermission, UserPermission } from "#lib/userPermissions.js";
import { redirect } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";

export const load = (({ locals }) => {
	if (!locals.authenticated) throw redirect(307, "/auth/login");
	if (!hasRolePermission(UserPermission.CREATE_EVENT, locals.user?.role)) {
		throw redirect(307, "/events");
	}
}) satisfies PageServerLoad;
