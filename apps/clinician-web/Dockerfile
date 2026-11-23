# ── Stage 1: Dependencies ─────────────────────────────────────────
FROM node:20-alpine AS deps

RUN corepack enable && corepack prepare pnpm@9.10.0 --activate

WORKDIR /app

# Copy workspace root configs
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml turbo.json ./

# Copy package.json files
COPY apps/clinician-web/package.json ./apps/clinician-web/
COPY packages/types/package.json ./packages/types/
COPY packages/validation/package.json ./packages/validation/
COPY packages/config/package.json ./packages/config/

# Install all dependencies
RUN pnpm install --frozen-lockfile

# ── Stage 2: Builder ─────────────────────────────────────────────
FROM node:20-alpine AS builder

RUN corepack enable && corepack prepare pnpm@9.10.0 --activate

WORKDIR /app

COPY --from=deps /app ./

# Copy source code
COPY packages/ ./packages/
COPY apps/clinician-web/ ./apps/clinician-web/

ENV NEXT_TELEMETRY_DISABLED=1

# Build shared packages + Next.js app
RUN pnpm --filter @rebuild-up/clinician-web... run build

# ── Stage 3: Production ──────────────────────────────────────────
FROM node:20-alpine AS production

# Security: non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3001
ENV HOSTNAME="0.0.0.0"

# Copy standalone output
COPY --from=builder /app/apps/clinician-web/.next/standalone ./
COPY --from=builder /app/apps/clinician-web/.next/static ./apps/clinician-web/.next/static
COPY --from=builder /app/apps/clinician-web/public ./apps/clinician-web/public

USER nextjs

EXPOSE 3001

CMD ["node", "apps/clinician-web/server.js"]
