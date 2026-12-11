<!-- @format -->
<script lang="ts">
	import { error } from "#lib/stores.js";
	import { applyAction, enhance } from "$app/forms";
	import * as RadioGroup from "#lib/components/ui/radio-group/index.js";
	import { Label } from "#lib/components/ui/label/index.js";
	import { Textarea } from "#lib/components/ui/textarea/index.js";
	import { Button } from "#lib/components/ui/button/index.js";
	import type { PageData, ActionData } from './$types';

	export let form: ActionData;
	
	let waitingForResult = false;
	let errorMails: undefined | string[];
	let periodsNumber = "1";
</script>

<svelte:head>
	<title>Mails | JDR-Poly</title>
</svelte:head>

<main>
	<h2>Envoyer des codes membres</h2>
	<div class="bg-orange-100 border-l-4 border-orange-500 text-orange-700 p-4" role="alert">
		<p class="font-bold">Attention!</p>
		<p>Du aux modifications du système de membres (DB), ce form n'est plus garanti de fonctionner correctement.</p>
	</div>
	<form
		method="POST"
		use:enhance={({}) => {
			waitingForResult = true;

			return async ({ result, update }) => {				
				waitingForResult = false;
				if (result.type == "success") {
					errorMails = form?.errorMails;
										
					if (errorMails == null || errorMails.length > 0) {
						update();
					}
				} else if (result.type === "error" && result.error.message) {
					$error = result.error.message;
				}
				await applyAction(result);
			};
		}}
	>	
		<RadioGroup.RadioGroup bind:value={periodsNumber} name="periodsNumber">
			<div class="flex items-center space-x-2">
				<RadioGroup.Item value="1" id="option-1" />
				<Label for="option-1">1 semestre</Label>
			</div>
			<div class="flex items-center space-x-2">
				<RadioGroup.Item value="2" id="option-2" />
				<Label for="option-2">2 semestres</Label>
			</div>
		</RadioGroup.RadioGroup>
		<Label>Emails</Label>
		<Textarea placeholder="test@gmail.com,dark.vador@jdrpoly.ch, informatique@jdrpoly.ch" name="emails" />
		<Button type="submit">Ajouter</Button>
	</form>

	{#if errorMails && errorMails.length > 0}
		<div id="error">
			<h3>Erreurs dans ces mails :</h3>
			<p>(Les autres mails ont bien été envoyés)</p>
			<ul>
				{#each errorMails as mail}
					<li>{mail}</li>
				{/each}
			</ul>
		</div>
	{/if}
</main>

<style lang="scss">
	main {
		width: 70%;
		margin: 8em auto;

		h2 {
			text-transform: uppercase;
			font-weight: 600;
			letter-spacing: 0.15em;
			margin: 15px 0;
		}

		#error {
			h3,
			p {
				color: red;
			}
			h3 {
				text-transform: uppercase;
				font-weight: 600;
				letter-spacing: 0.15em;
				margin-top: 2em;
			}
			ul {
				margin: 2em 0;
				margin-left: 35px;
			}
		}
	}
</style>
