# syntax=docker/dockerfile:1
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build
COPY notification-service/pom.xml ./
RUN --mount=type=cache,target=/root/.m2 mvn -B -ntp dependency:go-offline
COPY notification-service/src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B -ntp -DskipTests package && cp target/*.jar /app.jar

FROM eclipse-temurin:17-jre-jammy
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 10001 quickbite && useradd --uid 10001 --gid quickbite --no-create-home quickbite
WORKDIR /app
COPY --from=build /app.jar ./app.jar
USER 10001:10001
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
