FROM maven:3.9.12-eclipse-temurin-25 AS build

WORKDIR /workspace/backend
COPY backend/pom.xml ./
COPY backend/src ./src
COPY backend/application.properties backend/database.sql ./
COPY frontend ../frontend
RUN mvn -B -DskipTests package

FROM eclipse-temurin:25-jre
WORKDIR /app
COPY --from=build /workspace/backend/target/university-management-1.0.0.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
