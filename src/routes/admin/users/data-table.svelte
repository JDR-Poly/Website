<!-- @format -->

<!--
    Data table for admin users using TanStack Table v9.
    Pagination and sorting are handled by the API, so the table only renders
    the current page.
-->
<script lang="ts">
	import type { User } from "#gtypes";
	import {
		createColumnHelper,
		createTable,
		FlexRender,
		tableFeatures,
	} from "@tanstack/svelte-table";
	import * as Table from "#lib/components/ui/table/index.js";
	import { Button } from "#lib/components/ui/button/index.js";
	import { ArrowUpDown } from "@lucide/svelte";
	import { getTranslatedRoleName } from "#utils";
	import { withDependencies } from "#lib/tableState.js";

	export let users: User[];
	export let pageSize: number;

	let page = 0;
	let sortOrder: "asc" | "desc" = "desc";
	let lastPage = users.length <= pageSize;
	let displayedUsers = lastPage ? users : users.slice(0, -1);

	async function updateUsers() {
		fetch(`/api/users/search?number=${pageSize + 1}&sort=${sortOrder}&index=${page * pageSize}`) //always request one more to know if it's the last page.
			.then(async (res) => {
				return res.json();
			})
			.then((users: User[]) => {
				lastPage = users.length <= pageSize;
				displayedUsers = lastPage ? users : users.slice(0, -1);
			});
	}

	const features = tableFeatures({});

	const column = createColumnHelper<typeof features, User>();

	const columns = column.columns([
		column.accessor("id", {
			header: "Id",
		}),
		column.accessor("name", {
			header: "Nom",
		}),
		column.accessor("role", {
			header: "Rôle",
			cell: ({ getValue }) => getTranslatedRoleName(getValue().name),
		}),
		column.accessor("email", {
			header: "Email",
		}),
	]);

	const table = createTable({
		features,
		columns,
		get data() {
			return displayedUsers;
		},
	});

	$: headerGroups = table.getHeaderGroups();
	$: rows = withDependencies([displayedUsers], table.getRowModel().rows);
</script>

<div class="rounded-md border">
	<Table.Root>
		<Table.Header>
			{#each headerGroups as headerGroup (headerGroup.id)}
				<Table.Row>
					{#each headerGroup.headers as header (header.id)}
						<Table.Head>
							{#if header.column.id === "id"}
								<Button
									variant="ghost"
									onclick={() => {
										if (sortOrder === "asc") {
											sortOrder = "desc";
										} else {
											sortOrder = "asc";
										}
										updateUsers();
									}}
								>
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
							<a href={`/users/profile/${row.original.id}`} class="text-black block">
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
		onclick={() => {
			location.hash = "#page-start";
			page--;
			updateUsers();
		}}
		disabled={page <= 0}>Previous</Button
	>
	<Button
		variant="outline"
		size="sm"
		disabled={lastPage}
		onclick={() => {
			page++;
			updateUsers();
			location.hash = "#page-start";
		}}>Next</Button
	>
</div>
