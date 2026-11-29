#!/bin/sh
set -eu

# psql quotes both identifiers and values before executing generated SQL.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<'SQL'
\getenv auth_password AUTH_DB_PASSWORD
\getenv restaurant_password RESTAURANT_DB_PASSWORD
\getenv order_password ORDER_DB_PASSWORD
\getenv notification_password NOTIFICATION_DB_PASSWORD
\getenv payment_password PAYMENT_DB_PASSWORD

SELECT format('CREATE ROLE %I LOGIN PASSWORD %L', service, password)
FROM (VALUES
  ('quickbite_auth', :'auth_password'),
  ('quickbite_restaurant', :'restaurant_password'),
  ('quickbite_order', :'order_password'),
  ('quickbite_notification', :'notification_password'),
  ('quickbite_payment', :'payment_password')
) AS db(service, password)
\gexec

SELECT format('CREATE DATABASE %I OWNER %I', service, service)
FROM (VALUES ('quickbite_auth'), ('quickbite_restaurant'), ('quickbite_order'),
  ('quickbite_notification'), ('quickbite_payment')) AS db(service)
\gexec

SELECT format('REVOKE CONNECT ON DATABASE %I FROM PUBLIC', service)
FROM (VALUES ('quickbite_auth'), ('quickbite_restaurant'), ('quickbite_order'),
  ('quickbite_notification'), ('quickbite_payment')) AS db(service)
\gexec
SQL
