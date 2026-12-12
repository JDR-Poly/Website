/** @format */

import { db } from "#lib/server/postgresClient.js";
import { error as throwError } from "@sveltejs/kit";
import type { Handle, HandleServerError } from "@sveltejs/kit/hooks";
import { Roles } from "#lib/userPermissions.js";
import type { User } from "#gtypes";
import { logger } from "#lib/server/logger.js";
import { preload_settings } from "#lib/server/settings.js";
import { preloadGSheet } from "#lib/server/gsheetClient.js";

//Handle is fired before each request, it handles authentification already connected clients.
export const handle: Handle = async function ({ event, resolve }) {
	const session = event.cookies.get("session");

	//Default data to pass to sveltekit if no session
	event.locals.authenticated = false;
	event.locals.user = undefined;

	if (!session) {
		return resolve(event);
	}

	//Get user session
	const id = await db
		.one("SELECT user_id FROM sessions WHERE cookieId=$1", [session], (a) => a.user_id)
		.catch(() => false);
	if (!id) return resolve(event);

	//Get user
	const user: User = await db
		.one(
			`SELECT id, email, name, role, account_creation, is_email_validated, member_start, member_stop, discord_username
		FROM users_memberships_view WHERE id=$1`,
			[id],
		)
		.then((user) => {
			user.role = Roles[user.role].toJSON(); //From role string, get role object
			if (!user.role) {
				throw throwError(
					500,
					`User with email,id ${user.email},${user.id} has an invalid role ${user.role}`,
				);
			}
			return user;
		})
		.catch((err) => {
			throw throwError(500, err.message);
		});

	//Transfer data to sveltekit (locals itself is readonly in SvelteKit 3)
	event.locals.authenticated = true;
	event.locals.user = user;
	return resolve(event);
};

export const handleError: HandleServerError = ({ error, event, kind }) => {
	// Errors created with error(...) already match App.Error.
	if (kind === "app") {
		return error;
	}

	if (event.route.id === null) {
		// On route not found, keep the URL so the page can show it.
		return {
			status: 404,
			message: event.url.href,
		};
	}

	// Framework errors (404, 405, ...) are safe to show as-is.
	if (kind === "framework") {
		return error;
	}

	logger.error(error);
	return {
		status: 500,
		message: "Internal error",
	};
};

// Preload some data

preloadGSheet();
preload_settings();
