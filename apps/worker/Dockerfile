# ── Stage 1: Builder ──────────────────────────────────────────────
FROM node:20-alpine AS builder

RUN apk add --no-cache openssl libc6-compat
RUN corepack enable && corepack prepare pnpm@9.10.0 --activate

WORKDIR /app

# Copy workspace root configs
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml turbo.json ./

# Copy package.json files for dependency resolution
COPY apps/worker/package.json ./apps/worker/
COPY apps/api/package.json ./apps/api/
COPY packages/types/package.json ./packages/types/
COPY packages/config/package.json ./packages/config/

# Install all dependencies
RUN pnpm install --frozen-lockfile

# Copy Prisma schema and generate client
COPY apps/api/prisma ./apps/api/prisma
RUN pnpm --filter @rebuild-up/api exec prisma generate

# Copy source code
COPY packages/ ./packages/
COPY apps/worker/ ./apps/worker/

# Build
RUN pnpm --filter @rebuild-up/worker run build

# ── Stage 2: Production ──────────────────────────────────────────
FROM node:20-alpine AS production

RUN apk add --no-cache openssl libc6-compat

# Security: non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 worker

WORKDIR /app

# Copy built artifacts and dependencies from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/worker/dist ./apps/worker/dist
COPY --from=builder /app/apps/worker/package.json ./apps/worker/package.json

ENV NODE_ENV=production

USER worker

WORKDIR /app/apps/worker

CMD ["node", "dist/index.js"]
