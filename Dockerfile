# syntax=docker/dockerfile:1

FROM oven/bun:1 AS base

ENV FORCE_COLOR=0

WORKDIR /opt/docusaurus

FROM base AS dev

WORKDIR /opt/docusaurus
EXPOSE 3000
CMD ["bun", "run", "start", "--host", "0.0.0.0", "--poll", "1000"]

FROM base AS prod

WORKDIR /opt/docusaurus
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM prod AS serve

EXPOSE 3000
CMD ["bun", "run", "serve", "--host", "0.0.0.0", "--no-open"]

FROM caddy:2.11.9-alpine AS caddy

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=prod /opt/docusaurus/build /var/docusaurus

EXPOSE 80
