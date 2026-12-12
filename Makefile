docker:
	docker build -t jdrpoly-web .

db:
	npm run db:up
	npm run db:migrate

db_down:
	npm run db:down

db_reset:
	npm run db:reset
