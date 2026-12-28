FROM oven/bun:1 AS deps

WORKDIR /app
COPY servers/frontend/package.json servers/frontend/bun.lock ./servers/frontend/
RUN bun install --cwd servers/frontend --frozen-lockfile

FROM oven/bun:1

WORKDIR /app
COPY --from=deps /app/servers/frontend/node_modules ./servers/frontend/node_modules
COPY servers/frontend ./servers/frontend

WORKDIR /app/servers/frontend
RUN bun run build

EXPOSE 3000
CMD ["bun", "run", "start"]
