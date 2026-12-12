<!-- @format -->

# JDRPolyWeb

The goal of this project, it to create a new website for JDR-Poly : a commission of the AGEPoly. AGEPoly is an association of the EPFL

## Framework and technologies

This website works using Sveltekit (an application framework powered by Svelte and Vite)

The main language used is TypeScript, and the database is a **Postgresql database**

## How to help

1. Clone the project and run `npm install`
2. Create .env file with all the appropriates settings

```
BODY_SIZE_LIMIT=Infinity
DB_IP=
DB_PORT=
DB_NAME=
DB_USER=
DB_PASSWORD=
MAIL_HOST=
MAIL_PORT=
MAIL_USER=
MAIL_PASSWORD=
TURNSTILE_SECRET="1x0000000000000000000000000000000AA"
PUBLIC_DISCORD_CLIENT_ID=
DISCORD_CLIENT_SECRET=
PUBLIC_DISCORD_REDIRECT_URI=
```

`In a DEV environment, MAIL_HOST, MAIL_PORT, MAIL_USER and MAIL_PASSWORD are optional`
`TURNSTILE_SECRET is the secret for cloudflare turnstile`

3. Create a postgresql database named `jdrpoly_dev` (can be done with though docker with `make db` and stopped with `make db_down`)
4. Manually run the migration using `npm run migrator up`
5. Populate it with the development fixtures using `npm run db:seed`
6. Run using `npm run dev`

The seed is idempotent and only touches the rows it owns. It refuses to run
when `NODE_ENV=production`, and when the database name does not end in `_dev`
or `_test` — pass `--force` to override that check. It prints the seeded admin
credentials at the end; the defaults are stored in `scripts/seed/fixtures.mjs`
and can be overridden with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.

## How to build and run

1. run `npm run build`
2. (Optional) edit .env
3. Serve with `npm run start` (or `npm run start -- --http` if you don't want https)

https use express server under the hood (https://kit.svelte.dev/docs/adapter-node#custom-server),
you will need to modify server.js to set your own certificate.
