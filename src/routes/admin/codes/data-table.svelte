<!-- @format -->

<!--
    Data table for membership codes using TanStack Table v9.
    See: https://tanstack.com/table/latest/docs/framework/svelte/svelte-table
-->
<script lang="ts">
	import type { MembershipCode } from "#gtypes";
	import {
		createColumnHelper,
		createFilteredRowModel,
		createPaginatedRowModel,
		createSortedRowModel,
		createTable,
		columnFilteringFeature,
		FlexRender,
		globalFilteringFeature,
		rowPaginationFeature,
		rowSortingFeature,
		sortFn_datetime,
		tableFeatures,
	} from "@tanstack/svelte-table";
	import { writable } from "svelte/store";
	import * as Table from "#lib/components/ui/table/index.js";
	import { Button } from "#lib/components/ui/button/index.js";
	import { ArrowUpDown, RotateCw, Trash } from "@lucide/svelte";
	import { Input } from "#lib/components/ui/input/index.js";
	import { error, info } from "#lib/stores.js";
	import { refreshAll } from "$app/navigation";
	import { tableStateVersion, withDependencies } from "#lib/tableState.js";

	export let codes: MembershipCode[];

	// Track which tokens are currently being resent
	let resendingTokens = writable<Set<number>>(new Set());

	const features = tableFeatures({
		rowSortingFeature,
		columnFilteringFeature,
		globalFilteringFeature,
		rowPaginationFeature,
		sortedRowModel: createSortedRowModel(),
		filteredRowModel: createFilteredRowModel(),
		paginatedRowModel: createPaginatedRowModel(),
	});

	const dateFormater = new Intl.DateTimeFormat("fr-FR", {
		dateStyle: "long",
		timeStyle: "short",
		timeZone: "Europe/Paris",
	});

	const semestersLabels: Record<string, string> = {
		autumn: "Automne",
		spring: "Printemps",
		all: "Année complète",
	};

	const column = createColumnHelper<typeof features, MembershipCode>();

	const columns = column.columns([
		column.accessor("email", {
			header: "Email",
			enableSorting: false,
		}),
		column.accessor("semesters", {
			header: "Semestres",
			cell: ({ getValue }) => semestersLabels[getValue()] || getValue(),
			enableSorting: false,
			enableGlobalFilter: false,
		}),
		column.accessor("year", {
			header: "Année",
			enableSorting: false,
			enableGlobalFilter: false,
		}),
		column.accessor("email_sent", {
			header: "Date d'envoi",
			cell: ({ getValue }) => dateFormater.format(getValue()),
			sortFn: sortFn_datetime,
			enableGlobalFilter: false,
		}),
		column.display({
			id: "actions",
			header: "Actions",
			enableSorting: false,
			enableGlobalFilter: false,
		}),
	]);

	const table = createTable({
		features,
		columns,
		get data() {
			return codes;
		},
		initialState: {
			sorting: [{ id: "email_sent", desc: true }],
			pagination: { pageIndex: 0, pageSize: 15 },
		},
		enableSortingRemoval: false,
	});

	const version = tableStateVersion(table);

	$: headerGroups = withDependencies([$version], table.getHeaderGroups());
	$: rows = withDependencies([$version, codes], table.getRowModel().rows);
	$: canPreviousPage = withDependencies([$version], table.getCanPreviousPage());
	$: canNextPage = withDependencies([$version], table.getCanNextPage());

	async function handleResend(id: number) {
		resendingTokens.update((set) => {
			set.add(id);
			return new Set(set);
		});

		try {
			const response = await fetch(`/api/codes/resend`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					id,
				}),
			});

			if (!response.ok) {
				const errorData = await response.json();
				$error = `Erreur: ${errorData.message || "Échec de l'envoi"}`;
			} else {
				// Reload the page to show updated email_sent date
				refreshAll();
				$info = "Code renvoyé avec succès!";
			}
		} catch (err) {
			$error = "Erreur lors de l'envoi du code";
		} finally {
			resendingTokens.update((set) => {
				set.delete(id);
				return new Set(set);
			});
		}
	}

	async function handleDelete(id: number) {
		resendingTokens.update((set) => {
			set.add(id);
			return new Set(set);
		});

		try {
			const response = await fetch(`/api/codes`, {
				method: "DELETE",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					id,
				}),
			});

			if (!response.ok) {
				const errorData = await response.json();
				$error = `Erreur: ${errorData.message || "Échec de la suppression"}`;
			} else {
				// Reload the page
				refreshAll();
				$info = "Code supprimé avec succès!";
			}
		} catch (err) {
			$error = "Erreur lors de la suppression du code";
		} finally {
			resendingTokens.update((set) => {
				set.delete(id);
				return new Set(set);
			});
		}
	}
</script>

<div class="flex items-center justify-between py-4">
	<div class="flex items-center">
		<Input
			class="max-w-md"
			placeholder="Filtrer par email..."
			type="text"
			oninput={(event: Event) => table.setGlobalFilter((event.currentTarget as HTMLInputElement).value)}
		/>
	</div>
	<div>
		<slot name="actions"></slot>
	</div>
</div>
<div class="rounded-md border">
	<Table.Root>
		<Table.Header>
			{#each headerGroups as headerGroup (headerGroup.id)}
				<Table.Row>
					{#each headerGroup.headers as header (header.id)}
						<Table.Head>
							{#if header.column.id === "email_sent"}
								<Button variant="ghost" onclick={header.column.getToggleSortingHandler()}>
									<FlexRender {header} />
									<ArrowUpDown class={"ml-2 h-4 w-4"} />
								</Button>
							{:else}
								<FlexRender {header} />
							{/if}
						</Table.Head>
					{/each}
				</Table.Row>
			{/each}
		</Table.Header>
		<Table.Body>
			{#each rows as row (row.id)}
				<Table.Row>
					{#each row.getAllCells() as cell (cell.id)}
						<Table.Cell>
							{#if cell.column.id === "actions"}
								{@const id = Number(row.original.id)}
								<Button
									variant="outline"
									size="sm"
									disabled={$resendingTokens.has(id)}
									onclick={() => handleResend(id)}
								>
									<RotateCw
										class={`mr-2 h-4 w-4 ${$resendingTokens.has(id) ? "animate-spin" : ""}`}
									/>
									Renvoyer
								</Button>
								<Button
									variant="destructive"
									size="sm"
									disabled={$resendingTokens.has(id)}
									onclick={() => handleDelete(id)}
								>
									<Trash
										class={`mr-2 h-4 w-4 ${$resendingTokens.has(id) ? "animate-spin" : ""}`}
									/>
									Supprimer
								</Button>
							{:else}
								<FlexRender {cell} />
							{/if}
						</Table.Cell>
					{/each}
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</div>
<div class="flex items-center justify-end space-x-4 py-4">
	<Button variant="outline" size="sm" onclick={() => table.previousPage()} disabled={!canPreviousPage}>
		Précédent
	</Button>
	<Button variant="outline" size="sm" onclick={() => table.nextPage()} disabled={!canNextPage}>
		Suivant
	</Button>
</div>
