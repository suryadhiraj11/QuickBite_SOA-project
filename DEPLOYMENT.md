# Deploy QuickBite on an Azure Ubuntu VM

The default Compose stack starts Nginx, Eureka, the API Gateway, Auth, Restaurant, Order, Notification, and PostgreSQL. Nginx serves React and forwards same-origin `/api` requests. Gateway and Feign resolve services through Eureka. Only the web entry point is published. The existing Payment Service is buildable under the optional `payment` profile and remains outside the default stack and frontend.

## Local Compose

Install Docker with the Compose plugin. From the repository root, generate a private `.env` with `sh deploy/init-env.sh` or copy `.env.example` and fill each password and secret with a separate random value. On Windows, run the generator in a Unix shell or use a password generator. Keep the JWT key and internal service key at least 32 bytes. The environment file is gitignored.

```sh
docker compose config --quiet
docker compose up -d --build --wait
docker compose ps
```

Open `http://127.0.0.1:8088`. The host PostgreSQL installation is independent. Compose keeps its databases in the named `postgres-data` volume, initializes them on the first boot, and uses a separate database owner for each service. Reusing a volume keeps its original database passwords. Back up the volume's data before moving hosts or changing credentials. `docker compose down` stops the stack and retains the volume.

Sign up separately as a customer and restaurant owner with different email addresses. Public administrator signup is disabled in Compose. Optional `VITE_STOREFRONT_OWNER_EMAIL` limits discovery to a specific owner, and takes effect when the frontend image is rebuilt. By default the cluster starts with an empty catalogue. For STS, the shared JWT secret and local data source settings can be supplied as environment variables or in each module's ignored `quickbite-local.properties`. The existing settings in this checkout were moved into those files. Container builds exclude them. Previously committed credentials should be rotated in any environment where they were reused.

## Load balancing and smoke test

Start the base stack once before adding replicas, so the first Restaurant Service can initialize an empty database schema. Then scale it without assigning a host port or fixed container name.

```sh
docker compose up -d --wait --scale restaurant-service=2
docker compose ps restaurant-service
```

Follow the authenticated instance checks in [LOAD_BALANCING.md](LOAD_BALANCING.md) using `http://127.0.0.1:8088` as the gateway URL from the host. Both replicas use the same Eureka application name and distinct instance IDs. They share the same Restaurant database.

The integration check creates fixtures. Run it against a disposable project and choose a free host port if another stack is running.

```sh
QUICKBITE_HTTP_PORT=8089 docker compose -p quickbite-smoke up -d --build --wait
QUICKBITE_HTTP_PORT=8089 docker compose -p quickbite-smoke up -d --wait --scale restaurant-service=2
QUICKBITE_URL=http://127.0.0.1:8089 QUICKBITE_SMOKE_ALLOW_WRITES=1 node deploy/smoke-test.mjs --replicas
docker compose -p quickbite-smoke down
```

## Provision the VM

Install Terraform and the Azure CLI. Authenticate with `az login` and select your Azure subscription. Copy `deploy/terraform/terraform.tfvars.example` to `deploy/terraform/terraform.tfvars` and set your subscription ID, a unique DNS label, an administrator CIDR such as your own public IPv4 address with `/32`, and your SSH public key path. The defaults are Central India, `Standard_D2s_v5` with 8 GiB RAM, Ubuntu 22.04 LTS, and a Standard static public IP. Check SKU availability and quota in your subscription before applying.

```sh
terraform -chdir=deploy/terraform init
terraform -chdir=deploy/terraform validate
terraform -chdir=deploy/terraform plan -out=quickbite.tfplan
terraform -chdir=deploy/terraform apply quickbite.tfplan
terraform -chdir=deploy/terraform output
```

Terraform provisions infrastructure and installs Docker through cloud-init. SSH using the output, run `sudo cloud-init status --wait`, then check `sudo docker compose version`. Transfer a clean copy of the source to the VM. Exclude local environment files, `quickbite-local.properties`, Git history, IDE metadata, Terraform state, and build output.

## Start QuickBite over HTTPS

From the repository root on the VM, create a new private `.env` using the generator. Set `QUICKBITE_DOMAIN` to the Terraform `deployment_domain` output. The HTTPS override removes the direct Nginx port binding. Caddy accepts public traffic on ports 80 and 443, obtains a trusted certificate for the configured DNS name, and forwards requests to Nginx.

```sh
sh deploy/init-env.sh
# Add QUICKBITE_DOMAIN to .env before running the next command.
sudo docker compose -f docker-compose.yml -f docker-compose.tls.yml up -d --build --wait
sudo docker compose -f docker-compose.yml -f docker-compose.tls.yml ps
```

Use Terraform's `public_deployment_url` after the DNS name resolves and the certificate is issued. Use the same Compose files for later upgrades and scaling. PostgreSQL, Eureka, the gateway and individual services have no published host ports. SSH is restricted to the configured administrator CIDR.

Use direct HTTPS links for restaurant and menu images on the deployed site.

See the [AzureRM Linux VM reference](https://registry.terraform.io/providers/hashicorp/azurerm/latest/docs/resources/linux_virtual_machine) and [Docker Engine installation for Ubuntu](https://docs.docker.com/engine/install/ubuntu/).
