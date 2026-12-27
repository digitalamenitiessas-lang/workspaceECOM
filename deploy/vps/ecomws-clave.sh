#!/usr/bin/env bash
# Carga la clave de OpenRouter del asistente. Lee la clave por la entrada
# estándar (nunca como argumento, para que no quede en el historial):
#   ... | ssh root@2.25.185.242 ecomws-clave
set -euo pipefail
ENV=/home/ecomws/app/.env.local
[ "$(id -u)" -eq 0 ] || { echo "Correlo como root." >&2; exit 1; }
[ -f "$ENV" ] || { echo "No existe $ENV: primero hay que instalar la app." >&2; exit 1; }
IFS= read -r CLAVE || true
CLAVE=$(printf '%s' "$CLAVE" | tr -d '\r\n\t ' | sed 's/^\xEF\xBB\xBF//')
case "$CLAVE" in
  sk-or-*) ;;
  "") echo "No llegó ninguna clave." >&2; exit 1 ;;
  *) echo "Eso no parece una clave de OpenRouter (empiezan con sk-or-)." >&2; exit 1 ;;
esac
TMP=$(mktemp)
grep -v '^OPENROUTER_API_KEY=' "$ENV" > "$TMP" || true
printf 'OPENROUTER_API_KEY=%s\n' "$CLAVE" >> "$TMP"
install -o ecomws -g ecomws -m 600 "$TMP" "$ENV"
rm -f "$TMP"
systemctl restart ecomws
echo "Clave cargada (termina en ...${CLAVE: -4}). La app se reinició."
