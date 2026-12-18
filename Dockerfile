# syntax=docker/dockerfile:1
FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.20.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
# valores só para o build passar pela validação; os de verdade entram na execução
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build \
    NEXT_PUBLIC_SITE_URL=http://localhost:3000 \
    BETTER_AUTH_URL=http://localhost:3000 \
    BETTER_AUTH_SECRET=segredo-so-para-o-build-0123456789abcdef \
    NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

# aplica as migrations e o seed (imagem com a CLI do Prisma e o tsx)
FROM build AS migrate
CMD ["sh", "-c", "pnpm db:deploy && pnpm db:seed"]

FROM node:22-alpine AS runner
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 UPLOAD_DIR=/data/uploads
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app && mkdir -p /data/uploads && chown app:app /data/uploads
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
USER app
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --retries=6 CMD wget -qO- http://127.0.0.1:3000/api/menu >/dev/null || exit 1
CMD ["node", "server.js"]
