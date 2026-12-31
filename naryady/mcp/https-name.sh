#!/bin/sh
# Add a free DNS hostname to the existing Caddy installation.
set -eu
test "$(id -u)" = 0
host=naryady.213.21.251.207.sslip.io
cd /opt/chel
test -f Caddyfile
test -f /etc/naryady.env
getent ahostsv4 "$host" | grep -q '^213.21.251.207 '
vpn_listeners() {
  ss -H -lntup | awk '$1=="udp" && $5 ~ /:(443|8443)$/ && /hysteria/ {print $5, $7}' | sort
}
vpn_before=$(vpn_listeners)
test -n "$vpn_before"
backup="Caddyfile.before-orders-dns-$(date +%s)"
cp -p Caddyfile "$backup"
cp -p /etc/naryady.env /etc/naryady.env.before-dns
rollback() {
  cat "$backup" > Caddyfile
  cat /etc/naryady.env.before-dns > /etc/naryady.env
  (cd /opt/naryady && docker compose up -d orders)
  docker compose restart web
}
if ! grep -Fq "https://$host {" Caddyfile; then
  cp -p Caddyfile Caddyfile.dns-candidate
  printf '\nhttps://%s {\n bind 213.21.251.207\n reverse_proxy 127.0.0.1:8787\n}\n' "$host" >> Caddyfile.dns-candidate
  docker compose exec -T web caddy validate --config - --adapter caddyfile < Caddyfile.dns-candidate
  cat Caddyfile.dns-candidate > Caddyfile
fi
sed -i "s@^ORIGIN=.*@ORIGIN=https://$host@" /etc/naryady.env
if ! (cd /opt/naryady && docker compose up -d orders) ||
   ! docker compose restart web ||
   ! curl --connect-timeout 5 --max-time 10 --retry 8 --retry-all-errors --retry-delay 3 -fsS "https://$host/.well-known/oauth-authorization-server" >/dev/null ||
   [ "$(vpn_listeners)" != "$vpn_before" ]; then
  rollback
  exit 1
fi
echo "Ready: https://$host/mcp"
