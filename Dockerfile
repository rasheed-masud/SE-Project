# Build stage: compile the Java API with JDK 21
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY src ./src
RUN mkdir -p out \
    && find src -name '*.java' -print > out/sources.txt \
    && javac -Xlint:all -d out @out/sources.txt

# Runtime stage: small JRE image serving the API
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/out ./out
ENV PORT=8080
EXPOSE 8080
CMD ["java", "-cp", "out", "tictactoe.api.GameHttpServer"]
