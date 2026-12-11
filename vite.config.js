/** @format */

// vite.config.js
import path from "node:path";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import adapter from "@sveltejs/adapter-node";
import tailwindcss from "@tailwindcss/vite";

// SCSS variables are used by most <style lang="scss"> blocks, so inject them
// into every compiled stylesheet instead of using svelte-preprocess.
const scssVariables = path.resolve(process.cwd(), "static/sass/_variables.scss");

/** @type {import('vite').UserConfig} */
const config = {
	plugins: [
		tailwindcss(),
		sveltekit({
			preprocess: vitePreprocess({ script: true }),
			adapter: adapter(),
		}),
	],
	css: {
		preprocessorOptions: {
			scss: {
				additionalData: `@use "${scssVariables}" as *;\n`,
			},
		},
	},
	server: {
		watch: {
			// Playwright writes its reports while the dev server runs; without
			// this, every screenshot or saved session reloads the app mid-test.
			ignored: ["**/e2e/**", "**/test-results/**", "**/playwright-report/**", "**/blob-report/**"],
		},
	},
};

export default config;
