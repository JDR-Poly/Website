<!-- @format -->

# JDRPolyWeb

The goal of this project, it to create a new website for JDR-Poly : a commission of the AGEPoly. AGEPoly is an association of the EPFL

## Framework and technologies

This website works using Sveltekit (an application framework powered by Svelte and Vite)

The main language used is TypeScript, and the database is a **Postgresql database**

## Requirements

- Node.js 22 or newer
- Docker, for the local development database

## How to help

1. Clone the project and run `npm install`
2. Copy the environment file: `cp .env.example .env`
3. Start the database with `make db` (or `npm run db:up && npm run db:migrate`)

   This runs Postgres 18 in Docker (`compose.yml`), waits until it is healthy,
   creates the `jdrpoly_dev` database, and applies the migrations. Stop it with
   `make db_down` (or `npm run db:down`).

4. Populate it with the development fixtures using `npm run db:seed`
5. Run using `npm run dev`

`npm run db:reset` recreates the database from scratch: it drops the volume,
starts a fresh Postgres, migrates and seeds. `npm run db:setup` starts,
migrates and seeds in one go.

If another Postgres instance already listens on port 5432, set `DB_PORT` in
`.env` to a free port: the app, the migrator and compose all read `.env`.

The seed is idempotent and only touches the rows it owns. It refuses to run
when `NODE_ENV=production`, and when the database name does not end in `_dev`
or `_test` — pass `--force` to override that check. It prints the seeded admin
credentials at the end; the defaults are stored in `scripts/seed/fixtures.mjs`
and can be overridden with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.

## How to build and run

1. run `npm run build` (the production build reads `build.env`, not `.env`)
2. edit `.env` with the production values
3. Serve with `npm run start` (or `npm run start -- --http` if you don't want https)

https use express server under the hood (https://kit.svelte.dev/docs/adapter-node#custom-server),
you will need to modify server.js to set your own certificate.
