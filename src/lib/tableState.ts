/** @format */
import { readable } from "svelte/store";

type SubscribableTableStore = {
	subscribe: (callback: (value: unknown) => void) => { unsubscribe: () => void };
};

/**
 * Bridge TanStack Table's TanStack Store into a Svelte store.
 *
 * TanStack Table v9 exposes rune-aware atoms, but the admin data tables are
 * still written with the legacy Svelte syntax. Subscribing to the table store
 * gives those components a reactive value they can depend on whenever the
 * table state (sorting, filtering, pagination) changes.
 */
export function tableStateVersion(table: { store: SubscribableTableStore }) {
	return readable(0, (set) => {
		let version = 0;
		const subscription = table.store.subscribe(() => set(++version));
		return () => subscription.unsubscribe();
	});
}

/**
 * Returns `value` while referencing the given dependencies.
 *
 * Legacy reactive statements only re-run for values they statically reference.
 * TanStack table models are opaque, so this helper makes the data/version
 * dependencies explicit without relying on comma expressions.
 */
export function withDependencies<T>(_dependencies: unknown[], value: T): T {
	return value;
}
