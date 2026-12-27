#!/usr/bin/env bash
# Actualiza el espacio ECOM en el VPS:   ssh root@2.25.185.242 deploy-ecomws
# Si la compilación falla, NO reinicia y sigue la versión anterior.
set -euo pipefail
APP=ecomws
DIR=/home/$APP/app
PUERTO=3220
NODEBIN=/opt/node22/bin
[ "$(id -u)" -eq 0 ] || { echo "Correlo como root." >&2; exit 1; }
como_app() { sudo -u "$APP" env PATH="$NODEBIN:/usr/local/bin:/usr/bin:/bin" HOME="/home/$APP" NEXT_TELEMETRY_DISABLED=1 nice -n 19 "$@"; }

cd "$DIR"
antes=$(como_app git rev-parse --short HEAD)
if [ -n "$(como_app git status --porcelain --untracked-files=no)" ]; then
  echo "ERROR: hay cambios locales en el servidor. Revisalos antes de desplegar." >&2; exit 1
fi
echo "==> trayendo cambios"
como_app git pull --ff-only
despues=$(como_app git rev-parse --short HEAD)
[ "$antes" = "$despues" ] && echo "    sin cambios nuevos" || echo "    $antes -> $despues"
echo "==> dependencias"
como_app npm ci --no-audit --no-fund
echo "==> compilando"
como_app npm run build
echo "==> reiniciando"
systemctl restart "$APP"
CLAVE=$(grep '^ACCESO_CLAVE=' .env.local | cut -d= -f2)
for i in $(seq 1 15); do
  c=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 -b "ecom-acceso=$CLAVE" "http://127.0.0.1:$PUERTO/ingreso" || true)
  [ "$c" = "200" ] && { echo "    OK (intento $i). Desplegado: $despues"; exit 0; }
  sleep 2
done
echo "    FALLO: /ingreso no respondió 200" >&2
journalctl -u "$APP" -n 30 --no-pager >&2
exit 1
