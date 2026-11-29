# Demonstrate QuickBite load balancing

The API Gateway listens on port `8080` and resolves its `lb://` routes through Eureka on port `8761`. The gateway and the services with outbound Feign clients (Order and Payment) explicitly depend on Spring Cloud LoadBalancer. Feign clients resolve their targets by service name. The frontend continues to use the gateway for every API request.

## Start two instances of each service

1. Keep the existing PostgreSQL databases available and start Eureka and Auth Service as usual.
2. Build the updated API Gateway, Restaurant Service, and Order Service. Run `.\mvnw.cmd -DskipTests package` once from each service directory, or use `mvn -DskipTests package` if Maven is installed. Start the updated gateway on port `8080`.
3. Stop any older Restaurant Service and Order Service processes on ports `8082` and `8083`. From the repository root, run each line below in a separate PowerShell terminal. Use free, nonzero ports. These commands use the existing database settings and disable Hibernate schema changes during the demo.

```powershell
java -jar (Get-ChildItem .\restaurant-service\target\restaurant-service-*.jar | Select-Object -First 1).FullName --server.port=8082 --spring.jpa.hibernate.ddl-auto=none
java -jar (Get-ChildItem .\restaurant-service\target\restaurant-service-*.jar | Select-Object -First 1).FullName --server.port=8182 --spring.jpa.hibernate.ddl-auto=none
java -jar (Get-ChildItem .\order-service\target\order-service-*.jar | Select-Object -First 1).FullName --server.port=8083 --spring.jpa.hibernate.ddl-auto=none
java -jar (Get-ChildItem .\order-service\target\order-service-*.jar | Select-Object -First 1).FullName --server.port=8183 --spring.jpa.hibernate.ddl-auto=none
```

In the Eureka dashboard at `http://localhost:8761`, wait for two `UP` instances under each of `RESTAURANT-SERVICE` and `ORDER-SERVICE`. The instance ID uses `hostname:service-name:port`. Allow time for the gateway's registry and load-balancer caches to refresh.

## Confirm distribution through the gateway

Sign in with an existing QuickBite account. Both endpoints accept a valid bearer token from any supported role. They return the service name, Eureka instance ID, and listening port. They perform no database operations and send `Cache-Control: no-store`.

```powershell
$gateway = 'http://localhost:8080'
$credential = Get-Credential -Message 'Enter your existing QuickBite email and password'
try {
    $session = Invoke-RestMethod -Method Post -Uri "$gateway/api/auth/login" -ContentType 'application/json' -Body (@{
        email = $credential.UserName
        password = $credential.GetNetworkCredential().Password
    } | ConvertTo-Json)
    $headers = @{ Authorization = "Bearer $($session.token)" }

    foreach ($servicePath in 'restaurants', 'orders') {
        $responses = 1..12 | ForEach-Object {
            Invoke-RestMethod -Uri "$gateway/api/$servicePath/instance" -Headers $headers
        }
        $responses | Group-Object instanceId | Select-Object Count, Name
    }
}
finally {
    Remove-Variable credential, session, headers -ErrorAction SilentlyContinue
}
```

Expect two distinct IDs per service. The counts can vary if other requests reach the gateway during the sample. If only one ID appears, confirm both instances are running the updated build, both are `UP` in Eureka, and the gateway has refreshed its registry. Requests without a valid token should receive `401`. Stop the extra instances when the demo is complete.
