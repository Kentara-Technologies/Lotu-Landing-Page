#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ "${1:-}" != "--static" ]; then
  exec ./scripts/dev-api.sh "$@"
fi
echo "Static preview only. For waitlist and admin APIs run ./scripts/dev-api.sh on port 8788."
exec python3 -m http.server 8080 --bind 127.0.0.1 --directory public
