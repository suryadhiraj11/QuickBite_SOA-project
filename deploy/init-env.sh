#!/bin/sh
set -eu
umask 077
command -v openssl >/dev/null

if [ -e .env ]; then
  echo "An .env file already exists."
  exit 1
fi

for key in POSTGRES_PASSWORD AUTH_DB_PASSWORD RESTAURANT_DB_PASSWORD ORDER_DB_PASSWORD NOTIFICATION_DB_PASSWORD PAYMENT_DB_PASSWORD JWT_SECRET INTERNAL_SERVICE_KEY; do
  secret=$(openssl rand -hex 32)
  printf '%s=%s\n' "$key" "$secret"
done >.env
