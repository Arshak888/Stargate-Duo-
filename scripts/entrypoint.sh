#!/bin/sh
set -eu

echo "Applying database migrations..."
./node_modules/.bin/prisma migrate deploy

echo "Seeding the initial game catalog..."
node prisma/seed.mjs

echo "Starting Stargate Duo web service..."
exec node server.js
