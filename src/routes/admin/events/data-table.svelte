<!-- @format -->

<!--
    Data table for admin events using TanStack Table v9.
    See: https://tanstack.com/table/latest/docs/framework/svelte/svelte-table
-->
<script lang="ts">
	import type { Event } from "#gtypes";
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
		tableFeatures,
	} from "@tanstack/svelte-table";
	import * as Table from "#lib/components/ui/table/index.js";
	import { Button } from "#lib/components/ui/button/index.js";
	import { ArrowUpDown } from "@lucide/svelte";
	import { Input } from "#lib/components/ui/input/index.js";
	import { tableStateVersion, withDependencies } from "#lib/tableState.js";

	export let events: Event[];

	const features = tableFeatures({
		rowSortingFeature,
		columnFilteringFeature,
		globalFilteringFeature,
		rowPaginationFeature,
		sortedRowModel: createSortedRowModel(),
		filteredRowModel: createFilteredRowModel(),
		paginatedRowModel: createPaginatedRowModel(),
	});

	const dateFormater = new Intl.DateTimeFormat("fr-Fr", {
		dateStyle: "medium",
		timeStyle: "short",
		timeZone: "Europe/Paris",
	});

	const column = createColumnHelper<typeof features, Event>();

	const columns = column.columns([
		column.accessor("id", {
			header: "Id",
			enableGlobalFilter: false,
		}),
		column.accessor("title", {
			header: "Titre",
			enableSorting: false,
		}),
		column.accessor("category", {
			header: "Categorie",
			enableSorting: false,
		}),
		column.accessor((event) => Date.parse(event.date), {
			id: "date",
			header: "Date",
			cell: ({ getValue }) => dateFormater.format(getValue()),
			enableGlobalFilter: false,
		}),
	]);

	const table = createTable({
		features,
		columns,
		get data() {
			return events;
		},
		initialState: {
			sorting: [{ id: "id", desc: true }],
			pagination: { pageIndex: 0, pageSize: 15 },
		},
		enableSortingRemoval: false,
	});

	const version = tableStateVersion(table);

	let filter = "";

	$: headerGroups = withDependencies([$version], table.getHeaderGroups());
	$: rows = withDependencies([$version, events], table.getRowModel().rows);
	$: canPreviousPage = withDependencies([$version], table.getCanPreviousPage());
	$: canNextPage = withDependencies([$version], table.getCanNextPage());
	$: table.setGlobalFilter(filter);
</script>

<div class="flex items-center py-4">
	<Input
		class="max-w-md"
		placeholder="Filtrer par titre ou catégorie..."
		type="text"
		bind:value={filter}
	/>
</div>
<div class="rounded-md border">
	<Table.Root>
		<Table.Header>
			{#each headerGroups as headerGroup (headerGroup.id)}
				<Table.Row>
					{#each headerGroup.headers as header (header.id)}
						<Table.Head>
							{#if header.column.id === "id" || header.column.id === "date"}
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
							<!--
								I have yet to found a way to put a link on the whole row instead of the individual
								cells. Doing this on the whole row leads to display issues.
							-->
							<a href={`/events/${row.original.id}`} class="text-black block">
								<FlexRender {cell} />
							</a>
						</Table.Cell>
					{/each}
				</Table.Row>
			{/each}
		</Table.Body>
	</Table.Root>
</div>
<div class="flex items-center justify-end space-x-4 py-4">
	<Button
		variant="outline"
		size="sm"
		onclick={() => table.previousPage()}
		disabled={!canPreviousPage}>Previous</Button
	>
	<Button
		variant="outline"
		size="sm"
		onclick={() => table.nextPage()}
		disabled={!canNextPage}>Next</Button
	>
</div>
