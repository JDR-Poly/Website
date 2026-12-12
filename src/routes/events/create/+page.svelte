<!-- @format -->
<script lang="ts">
	import { error, info, warning } from "#lib/stores.js";
	import { categories, returnJoinEventRoles } from "#lib/evenementsUtils.js";
	import Compressor from "compressorjs";
	import { getBase64, getTranslatedRoleName } from "#lib/utils.js";
	import { page } from "$app/state";
	import { goto } from "$app/navigation";
	import * as Select from "#lib/components/ui/select/index.js";
	import Label from "#components/ui/label/label.svelte";
	import { Button } from "#lib/components/ui/button/index.js";
	import { Input } from "#lib/components/ui/input/index.js";
	import { Textarea } from "#lib/components/ui/textarea/index.js";
	import { DateInput } from "date-picker-svelte";
	import Checkbox from "#components/ui/checkbox/checkbox.svelte";

	// DateInput defaults to January of 20 years ago through December 31 of the
	// current year, and clamps (rather than rejects) values outside that range.
	// Widen it so events and subscription windows can be planned ahead.
	const now = new Date();
	const pickerMin = now;
	const pickerMax = new Date(now.getFullYear() + 5, 11, 31, 23, 59, 59, 999);

	let title = "";
	let description = "";
	let date: Date = new Date(Date.now());
	let category = categories[0];
	let image: File | Blob | undefined;
	let inscription = false;
	let inscription_group: string = "MEMBER";
	let inscription_limit: number | null = null;
	let inscription_start: Date | null = null;
	let inscription_stop: Date | null = null;

	//Not actual stored values in the database
	let isInscriptionStop = false;
	let hasInscriptionLimit = false;
	let submitDisabled = true;
	let isImageProcessing = false;

	async function submit() {
		if (isImageProcessing) {
			$warning = "L'image est en cours de traitement. Attendez 5 secondes et recommencez.";
			return;
		}

		fetch("/api/events", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				title,
				category,
				date: date,
				image: image ? await getBase64(image) : null,
				description,
				inscription,
				inscription_group,
				inscription_limit,
				inscription_start: inscription_start,
				inscription_stop: inscription_stop,
			}),
		}).then(async (res) => {
			const body = await res.json();
			if (res.ok) {
				goto("/events/" + body.id);
				$info = "L'évènement a bien été créé";
			} else {
				$error = body.message;
			}
		});
	}

	function handleImageChange(value: Event) {
		const images = (value.target as HTMLInputElement).files;
		if (images && images[0]) {
			if (images[0].size > 4e6) {
				$warning = "Image max 4MB";
				(value.target as HTMLInputElement).value = "";
				image = undefined;
			} else {
				isImageProcessing = true;
				console.log("Processing image");

				new Compressor(images[0], {
					quality: 0.6,
					mimeType: "image/webp",
					maxWidth: 1536,
					maxHeight: 864,
					async success(result) {
						console.log("Image processing finished.");
						image = result;
						isImageProcessing = false;
					},
					error(err) {
						(value.target as HTMLInputElement).value = "";
						$error = "An error occured, see console";
						console.log(err.message);
					},
				});
			}
		}
	}
</script>

<svelte:head>
	<!-- Primary Meta Tags -->
	<title>Créer un événement | JDR-Poly</title>
	<meta name="title" content="Créer un événement | JDR-Poly" />
	<meta name="description" content="Créer un événement." />

	<!-- Open Graph / Facebook -->
	<meta property="og:type" content="website" />
	<meta property="og:url" content={page.url.href} />
	<meta property="og:title" content="Créer un événement | JDR-Poly" />
	<meta property="og:description" content="Créer un événement." />
</svelte:head>

<main>
	<div id="img" />
	<div id="wrapper">
		<form
			onchange={() => {
				submitDisabled = (() => {
					if (!title || !category || !date) return true;

					if (inscription && (!inscription_group || !inscription_start)) return true;
					if (isInscriptionStop && !inscription_stop) return true;
					return false;
				})();
			}}
		>
			<div class="dialog-input-elem flex w-full max-w-sm flex-col gap-1.5">
				<Label for="category">Catégorie</Label>
				<Select.Root type="single" bind:value={category}>
					<Select.Trigger class="dialog-input-elem w-[180px]" id="category">
						{category || "Catégorie"}
					</Select.Trigger>
					<Select.Content>
						{#each categories as selectCategory}
							<Select.Item value={selectCategory}>{selectCategory}</Select.Item>
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
			<div class="dialog-input-elem flex w-full max-w-sm flex-col gap-1.5">
				<Label for="title">Titre</Label>
				<Input type="text" id="title" bind:value={title} />
			</div>

			<div class="dialog-input-elem grid w-11/12 gap-1.5">
				<Label for="description">Description</Label>
				<Textarea id="description" bind:value={description} class="min-h-64" />
			</div>

			<div class="dialog-input-elem flex w-full max-w-sm flex-col gap-1.5">
				<Label for="date">Date</Label>
				<DateInput
					bind:value={date}
					min={pickerMin}
					max={pickerMax}
					timePrecision="minute"
					id="date"
					closeOnSelection
				/>
			</div>

			<div class="dialog-input-elem grid w-full max-w-sm items-center gap-1.5">
				<Label for="image">Image</Label>
				<Input id="image" type="file" onchange={handleImageChange} />
			</div>

			<div class="dialog-input-elem flex items-center space-x-2">
				<Checkbox id="inscription-checkbox" bind:checked={inscription} />
				<Label
					for="inscription-checkbox"
					class="text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
				>
					Inscription
				</Label>
			</div>

			{#if inscription}
				<div class="dialog-input-elem grid w-full gap-1.5">
					<Label for="inscription-group">Rôle d'inscription</Label>
					<Select.Root type="single" bind:value={inscription_group}>
						<Select.Trigger class="w-[180px]" id="inscription-group">
							{inscription_group
								? getTranslatedRoleName(inscription_group)
								: "Rôle d'inscription"}
						</Select.Trigger>
						<Select.Content>
							{#each returnJoinEventRoles() as role}
								<Select.Item value={role}>{getTranslatedRoleName(role)}</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>
				</div>

				<div class="dialog-input-elem flex w-full max-w-sm flex-col gap-1.5">
					<Label for="inscription_start">Début d'inscription</Label>
					<DateInput
						bind:value={inscription_start}
						max={pickerMax}
						timePrecision="minute"
						id="inscription_start"
						closeOnSelection
					/>
				</div>

				<div class="dialog-input-elem flex items-center space-x-2">
					<Checkbox
						id="inscription-limit-checkbox"
						bind:checked={hasInscriptionLimit}
						onclick={() => {
							if (hasInscriptionLimit) {
								inscription_limit = 16;
							} else if (!hasInscriptionLimit) {
								inscription_limit = null;
							}
						}}
					/>
					<Label
						for="inscription-limit-checkbox"
						class="text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
					>
						Limite d'inscriptions
					</Label>
				</div>

				{#if hasInscriptionLimit}
					<div class="dialog-input-elem flex w-full max-w-sm flex-col gap-1.5">
						<Label for="inscription-limit">Nombre d'inscription</Label>
						<Input type="number" id="inscription-limit" bind:value={inscription_limit} />
					</div>
				{/if}

				<div class="dialog-input-elem flex items-center space-x-2">
					<Checkbox
						id="inscription-stop-checkbox"
						bind:checked={isInscriptionStop}
						onclick={() => {
							if (!isInscriptionStop) {
								inscription_stop = null;
							} else {
								inscription_stop = new Date(Date.now());
							}
						}}
					/>
					<Label
						for="inscription-stop-checkbox"
						class="text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
					>
						Fin d'inscription
					</Label>
				</div>

				{#if isInscriptionStop}
					<div class="dialog-input-elem flex w-full max-w-sm flex-col gap-1.5">
						<Label for="inscription-stop">Date de fin d'inscription</Label>
						<DateInput
							bind:value={inscription_stop}
							max={pickerMax}
							timePrecision="minute"
							id="inscription-stop"
							closeOnSelection
						/>
					</div>
				{/if}
			{/if}

			<Button disabled={submitDisabled} onclick={submit}>Créer l'événement</Button>
		</form>
	</div>
</main>

<style lang="scss">
	:root {
		--date-input-width: fit-content; //Makes date input take more width space
	}
	main {
		min-height: 90vh;
		position: relative;
		overflow: hidden;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		padding: 15px;

		#img {
			filter: blur(3px);
			background: url("/images/events/banner.webp") center/cover;
			position: absolute;
			height: 100%;
			width: 100%;
		}

		.dialog-input-elem {
			margin-top: 1.25rem;
			margin-bottom: 1.25rem;
			margin-left: 0.5rem;
		}
	}

	#wrapper {
		width: 700px;
		background: #fff;
		border-radius: 10px;
		overflow: hidden;
		padding: 72px 55px 90px;
		z-index: 1;
	}
</style>
