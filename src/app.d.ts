/** @format */

// See https://svelte.dev/docs/kit/types#app
// for information about these interfaces

import type { User } from "./types";

// and what to do when importing types
declare global {
	declare namespace App {
		interface Locals {
			authenticated: boolean;
			user?: User;
		}
	}
}

export {};
