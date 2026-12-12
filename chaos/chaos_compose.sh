#!/usr/bin/env bash
set -euo pipefail

COMPOSE_FILE="infrastructure/docker/compose.yaml"

usage() {
  echo "Usage: $0 {kill-agent|kill-vllm|restart-gateway}" >&2
  exit 1
}

if [ $# -ne 1 ]; then
  usage
fi

case "$1" in
  kill-agent)
    date -u +%FT%TZ
    docker compose -f "$COMPOSE_FILE" kill agent
    docker compose -f "$COMPOSE_FILE" start agent
    date -u +%FT%TZ
    ;;
  kill-vllm)
    date -u +%FT%TZ
    docker compose -f "$COMPOSE_FILE" kill vllm
    docker compose -f "$COMPOSE_FILE" start vllm
    date -u +%FT%TZ
    ;;
  restart-gateway)
    date -u +%FT%TZ
    docker compose -f "$COMPOSE_FILE" restart gateway
    date -u +%FT%TZ
    ;;
  *)
    usage
    ;;
esac
