#!/bin/sh
set -e
node apps/api/dist/db/run-init.js
node apps/api/dist/db/run-seed.js
exec node apps/api/dist/bin/www.js
