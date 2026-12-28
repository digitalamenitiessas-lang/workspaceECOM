#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Instala el espacio de trabajo ECOM · Digital Amenities en el VPS. Una sola vez.
# Correr como root:   bash instalar.sh <dominio> [<dominio extra> ...]
#
# Antes de correrlo:
#   1. Subir los datos reales (no están en el repo):
#        scp datos/semilla.json root@2.25.185.242:/root/ecomws-semilla.json
#   2. Si el dominio es propio, crear el registro A en Cloudflare (DNS only).
#      Un *.sslip.io funciona sin DNS.
#
# Qué hace (se puede volver a correr: no pisa lo que ya existe):
#   - usuario ecomws, base Postgres propia (ecomws) y .env.local con secretos al azar
#   - clona el repo, instala, compila (nice 19) y crea ecomws.service (127.0.0.1:3220)
#   - sitio de Caddy en /etc/caddy/ecomws.caddy, con respaldo del Caddyfile
#   - deploy-ecomws (actualizar), ecomws-clave (cargar la clave de OpenRouter)
#     y un respaldo diario de la base y los adjuntos en /root/respaldos/ecomws
# ---------------------------------------------------------------------------
set -euo pipefail

APP=ecomws
DIR=/home/$APP/app
PUERTO=3220
NODEBIN=/opt/node22/bin
REPO=https://github.com/digitalamenitiessas-lang/workspaceECOM.git
SEMILLA=/root/ecomws-semilla.json

[ "$(id -u)" -eq 0 ] || { echo "Correlo como root." >&2; exit 1; }
[ $# -ge 1 ] || { echo "Uso: bash instalar.sh <dominio> [<dominio extra> ...]" >&2; exit 1; }
DOMINIOS="$*"
PRINCIPAL="$1"
al_azar() { openssl rand -hex "$1"; }
como_app() { sudo -u "$APP" env PATH="$NODEBIN:/usr/local/bin:/usr/bin:/bin" HOME="/home/$APP" NEXT_TELEMETRY_DISABLED=1 nice -n 19 "$@"; }

echo "==> usuario $APP"
id "$APP" >/dev/null 2>&1 || useradd --create-home --shell /usr/sbin/nologin "$APP"

echo "==> código"
if [ ! -d "$DIR/.git" ]; then
  sudo -u "$APP" git clone "$REPO" "$DIR"
fi

echo "==> datos iniciales"
if [ ! -f "$DIR/datos/semilla.json" ]; then
  [ -f "$SEMILLA" ] || { echo "Falta $SEMILLA (los datos reales). Subilo con scp y volvé a correr." >&2; exit 1; }
  install -o "$APP" -g "$APP" -m 600 "$SEMILLA" "$DIR/datos/semilla.json"
fi

echo "==> base de datos"
ENV="$DIR/.env.local"
if [ ! -f "$ENV" ]; then
  CLAVE_DB=$(al_azar 24)
  if sudo -u postgres psql -tAc "select 1 from pg_roles where rolname='$APP'" | grep -q 1; then
    sudo -u postgres psql -qc "alter role $APP with password '$CLAVE_DB'"
  else
    sudo -u postgres psql -qc "create role $APP login password '$CLAVE_DB'"
  fi
  sudo -u postgres psql -tAc "select 1 from pg_database where datname='$APP'" | grep -q 1 || sudo -u postgres createdb -O "$APP" "$APP"
  cat > "$ENV" <<EOF
# Generado por instalar.sh el $(date +%F). No se sube al repositorio.
DATABASE_URL=postgres://$APP:$CLAVE_DB@127.0.0.1:5432/$APP
SESION_SECRETO=$(al_azar 32)
FEED_TOKEN=$(al_azar 24)
ACCESO_CLAVE=$(al_azar 12)
URL_PUBLICA=https://$PRINCIPAL
OPENROUTER_API_KEY=
OPENROUTER_MODEL=anthropic/claude-sonnet-5.6
EOF
  chown "$APP:$APP" "$ENV"; chmod 600 "$ENV"
fi

echo "==> dependencias y compilación (puede tardar unos minutos)"
cd "$DIR"
como_app npm ci --no-audit --no-fund
como_app npm run build

echo "==> servicio"
cat > /etc/systemd/system/$APP.service <<EOF
[Unit]
Description=Espacio de trabajo ECOM · Digital Amenities (Next.js)
After=network-online.target postgresql.service
Wants=network-online.target

[Service]
Type=simple
User=$APP
Group=$APP
WorkingDirectory=$DIR
Environment=PATH=$NODEBIN:/usr/local/bin:/usr/bin:/bin
Environment=NEXT_TELEMETRY_DISABLED=1
Environment=HOME=/home/$APP
ExecStart=$NODEBIN/node $DIR/node_modules/next/dist/bin/next start -H 127.0.0.1 -p $PUERTO
Restart=always
RestartSec=5
Nice=10
CPUWeight=50
IOWeight=50
MemoryMax=512M

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now "$APP"
systemctl restart "$APP"

echo "==> comandos de mantenimiento"
install -m 755 "$DIR/deploy/vps/deploy-ecomws.sh" /usr/local/bin/deploy-ecomws
install -m 755 "$DIR/deploy/vps/ecomws-clave.sh" /usr/local/bin/ecomws-clave
mkdir -p /root/respaldos/ecomws
cat > /etc/cron.daily/ecomws-respaldo <<'EOF'
#!/bin/sh
# Respaldo diario de la base y de los archivos adjuntos del espacio ECOM; guarda los últimos 30.
sudo -u postgres pg_dump ecomws | gzip > /root/respaldos/ecomws/ecomws-$(date +%F).sql.gz
ls -1t /root/respaldos/ecomws/*.sql.gz | tail -n +31 | xargs -r rm -f
if [ -d /home/ecomws/app/.local/archivos ]; then
  tar -czf /root/respaldos/ecomws/archivos-$(date +%F).tar.gz -C /home/ecomws/app/.local archivos
  ls -1t /root/respaldos/ecomws/archivos-*.tar.gz | tail -n +31 | xargs -r rm -f
fi
EOF
chmod 755 /etc/cron.daily/ecomws-respaldo

echo "==> Caddy"
# Solo se activan los dominios que ya apuntan acá: si Caddy pide un certificado
# para un nombre que no resuelve, falla, y varios fallos bloquean el dominio.
CADDY=/etc/caddy/$APP.caddy
IP=$(curl -s --max-time 5 https://api.ipify.org || true)
ACTIVOS=""
for d in $DOMINIOS; do
  # Se pregunta a un DNS público (como hará Let's Encrypt): el del servidor puede
  # tener guardado un «no existe» de antes de crear el registro.
  r=$(dig +short A "$d" @1.1.1.1 2>/dev/null | tail -1 || true)
  [ -n "$r" ] || r=$(getent ahostsv4 "$d" | awk 'NR==1{print $1}' || true)
  if [ -n "$IP" ] && [ "$r" = "$IP" ]; then ACTIVOS="$ACTIVOS $d"; else echo "   ! $d todavía no apunta a este servidor: lo dejo para después"; fi
done
ACTIVOS=$(echo $ACTIVOS)
if [ -n "$ACTIVOS" ]; then
  {
    echo "# Espacio de trabajo ECOM · Digital Amenities — Next.js en 127.0.0.1:$PUERTO ($APP.service)"
    echo "# Para sumar un dominio: volver a correr instalar.sh con todos los dominios."
    echo "${ACTIVOS// /, } {"
    echo "	reverse_proxy 127.0.0.1:$PUERTO {"
    echo "		header_up X-Real-IP {remote_host}"
    echo "	}"
    echo "	encode zstd gzip"
    echo "}"
  } > "$CADDY"
  if ! grep -q "import $CADDY" /etc/caddy/Caddyfile; then
    cp /etc/caddy/Caddyfile "/etc/caddy/Caddyfile.respaldo-$(date +%Y%m%d-%H%M)-antes-de-$APP"
    printf '\n# Espacio de trabajo ECOM · Digital Amenities, Next.js en 127.0.0.1:%s (agregado %s)\nimport %s\n' "$PUERTO" "$(date +%F)" "$CADDY" >> /etc/caddy/Caddyfile
  fi
  if caddy validate --config /etc/caddy/Caddyfile >/tmp/ecomws-caddy.log 2>&1; then
    systemctl reload caddy
  else
    # Nunca dejar el Caddyfile roto: tiraría todos los sitios en la próxima recarga
    sed -i "\#import $CADDY#d" /etc/caddy/Caddyfile
    rm -f "$CADDY"
    echo "   ERROR: Caddy rechazó la configuración; la saqué y no recargué nada." >&2
    tail -5 /tmp/ecomws-caddy.log >&2
    exit 1
  fi
  echo "   Caddy sirve: $ACTIVOS"
else
  echo "   Ningún dominio apunta acá todavía: no toqué Caddy."
fi

echo "==> verificando"
CLAVE_ACCESO=$(grep '^ACCESO_CLAVE=' "$ENV" | cut -d= -f2)
for i in $(seq 1 20); do
  c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 -b "ecom-acceso=$CLAVE_ACCESO" "http://127.0.0.1:$PUERTO/ingreso" || true)
  [ "$c" = "200" ] && break
  sleep 2
done
[ "$c" = "200" ] && echo "   OK: la app responde." || { echo "   FALLO: /ingreso respondió $c" >&2; journalctl -u "$APP" -n 30 --no-pager >&2; exit 1; }

rm -f "$SEMILLA"
echo
echo "Listo. Enlace de invitación (mandalo por privado):"
for d in ${ACTIVOS:-$PRINCIPAL}; do echo "   https://$d/?k=$CLAVE_ACCESO"; done
grep -q '^OPENROUTER_API_KEY=.\+' "$ENV" || echo "Falta la clave del asistente: cargala con scripts/cargar-clave-asistente.ps1 desde tu computadora."
