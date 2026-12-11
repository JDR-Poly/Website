/** @format */

import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
/** @format */

import adapter from "@sveltejs/adapter-node";

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess({ script: true }),

	kit: {
		adapter: adapter(),
		/*csp: {
            directives: {
                'script-src': ['self', 'https://challenges.cloudflare.com', 'https://ajax.cloudflare.com', 'ajax.cloudflare.com'],
				'object-src': ['self'],
				'frame-src' : ['self', 'https://challenges.cloudflare.com'] 
            },
			mode: "auto"
        }*/
	},
};

export default config;
