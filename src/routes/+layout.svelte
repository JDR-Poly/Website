<!-- @format -->
<script lang="ts">
	import "../app.pcss";
    import AlertDisplay from "$lib/components/AlertDisplay.svelte";
    import Navbar from "./_layout/Navbar.svelte";
    import Footer from "./_layout/Footer.svelte";
	import type { PageData } from "./$types";

    export let data: PageData;
</script>

<nav>
	<Navbar {data}></Navbar>
</nav>

<slot></slot>

<Footer 
    discord_link={data.discord_link} 
    telegram_link={data.telegram_link} 
    instagram_link={data.instagram_link}
></Footer>

<AlertDisplay></AlertDisplay>

<style lang="scss" global>
	@use "../../static/sass/layout" as *;
</style>
