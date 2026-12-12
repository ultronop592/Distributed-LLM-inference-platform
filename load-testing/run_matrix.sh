#!/usr/bin/env bash
set -euo pipefail

if [ -z "${API_KEY:-}" ]; then
  echo "API_KEY must be set" >&2
  exit 1
fi

USERS="${USERS:-1 10 25 50}"
DURATION="${DURATION:-60s}"
LABEL="${LABEL:-run}"
HOST="${HOST:-http://localhost:8080}"

mkdir -p results

for users in $USERS; do
  locust -f locustfile.py --headless -u "$users" -r "$users" -t "$DURATION" --host "$HOST" --csv "results/${LABEL}_u${users}"
  sleep 10
done
