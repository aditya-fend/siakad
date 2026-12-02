FROM golang:1.23-bookworm AS build

WORKDIR /src
ENV GOSUMDB=off GOFLAGS=-mod=mod CGO_ENABLED=0

COPY api/go.mod api/go.sum ./
RUN go mod download

COPY api/ ./
# The generated Prisma client is checked into api/db in this workspace.
# Regenerate it only when cloning without those generated files.
RUN if [ ! -f db/db_gen.go ]; then go run github.com/steebchen/prisma-client-go generate; fi \
    && go build -trimpath -ldflags="-s -w" -o /out/siakad-api .

FROM debian:bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates curl libssl3 libgcc-s1 \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /out/siakad-api /usr/local/bin/siakad-api

ENV PORT=8080
EXPOSE 8080

HEALTHCHECK --interval=10s --timeout=3s --start-period=15s --retries=6 \
  CMD curl -fsS "http://localhost:${PORT}/api/health" || exit 1

CMD ["siakad-api"]
