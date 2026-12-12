/** @format */

export function validateEmail(email?: string): boolean {
	if (!email) return false;
	return new RegExp("^[a-zA-Z0-9.!#$%&’*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:.[a-zA-Z0-9-]+)*$").test(email);
}
