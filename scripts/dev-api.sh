#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
exec npx wrangler pages dev --ip 127.0.0.1 --port "${LOTU_DEV_PORT:-8788}" "$@"
