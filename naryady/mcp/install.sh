#!/bin/sh
# Run as root on the existing CHEL host, in /opt/naryady.
set -eu
cd /opt/naryady
test "$(id -u)" = 0
test -f /opt/chel/Caddyfile
cd /opt/chel
vpn_listeners() {
  ss -H -lntup | awk '$1=="udp" && $5 ~ /:(443|8443)$/ && /hysteria/ {print $5, $7}' | sort
}
vpn_before=$(vpn_listeners)
test -n "$vpn_before"
origin=$(awk '/^https:\/\/[0-9.]+ \{/ {print $1}' Caddyfile)
test -n "$origin"
grep -q '^ reverse_proxy 127\.0\.0\.1:18089$' Caddyfile
cd /opt/naryady
if [ ! -e /etc/naryady.env ]; then
  umask 077
  secrets=$(mktemp -d)
  docker run --rm --network none -v "$PWD/init.mjs:/init.mjs:ro" -v "$secrets:/output" node:24-alpine sh -ec 'node /init.mjs "$1"; cp -p /etc/naryady.env /output/keys' sh "$origin"
  install -m 600 "$secrets/keys" /etc/naryady.env
  rm "$secrets/keys"
  rmdir "$secrets"
fi
grep -Fxq "ORIGIN=$origin" /etc/naryady.env
docker compose build orders
docker compose up -d orders
curl -fsS --retry 5 --retry-connrefused http://127.0.0.1:8787/.well-known/oauth-authorization-server >/dev/null
cd /opt/chel
if ! grep -q '@orders path' Caddyfile; then
  backup="Caddyfile.before-orders-$(date +%s)"
  cp -p Caddyfile "$backup"
  awk '/^ reverse_proxy 127.0.0.1:18089$/ {
    print " @orders path /mcp /snapshot /authorize /token /.well-known/oauth-authorization-server /.well-known/oauth-protected-resource /.well-known/oauth-protected-resource/mcp"
    print " reverse_proxy @orders 127.0.0.1:8787"
  } {print}' "$backup" > Caddyfile.candidate
  docker compose exec -T web caddy validate --config - --adapter caddyfile < Caddyfile.candidate
  test "$(vpn_listeners)" = "$vpn_before"
  cat Caddyfile.candidate > Caddyfile
  if ! docker compose restart web || ! curl -fsS --max-time 10 --retry 5 --retry-connrefused "$origin/.well-known/oauth-authorization-server" >/dev/null ||
      [ "$(vpn_listeners)" != "$vpn_before" ] || [ "$(curl -sS --max-time 10 -o /dev/null -w '%{http_code}' "$origin/mcp")" != 401 ]; then
    cat "$backup" > Caddyfile
    docker compose restart web
    exit 1
  fi
fi
test "$(curl -sS -o /dev/null -w '%{http_code}' "$origin/mcp")" = 401
echo "Ready: $origin/mcp"
