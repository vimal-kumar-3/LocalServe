# Build stage: Maven comes from the image, so nothing needs to be installed globally.
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src ./src
# Tests need a PostgreSQL server, so run them before pushing, not during the image build.
RUN mvn -B -ntp clean package -Dmaven.test.skip=true

# Runtime stage
FROM eclipse-temurin:21-jre
RUN useradd --system --uid 10001 takumi
WORKDIR /app
COPY --from=build /build/target/takumi-backend-1.0.0.jar app.jar
USER takumi
ENV SPRING_PROFILES_ACTIVE=production
# Sized for a 512 MB, 0.1 CPU instance.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=60 -XX:+UseSerialGC -Xss512k -XX:TieredStopAtLevel=1"
EXPOSE 10000
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
