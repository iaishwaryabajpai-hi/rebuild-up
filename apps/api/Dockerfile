# ── Stage 1: Builder ──────────────────────────────────────────────
FROM node:20-alpine AS builder

RUN apk add --no-cache openssl libc6-compat
RUN corepack enable && corepack prepare pnpm@9.10.0 --activate

WORKDIR /app

# Copy workspace root configs
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml turbo.json ./

# Copy all package.json files (workspace structure)
COPY apps/api/package.json ./apps/api/
COPY packages/types/package.json ./packages/types/
COPY packages/validation/package.json ./packages/validation/
COPY packages/auth/package.json ./packages/auth/
COPY packages/config/package.json ./packages/config/
COPY packages/clinical-form-engine/package.json ./packages/clinical-form-engine/
COPY packages/clinical-rules/package.json ./packages/clinical-rules/
COPY packages/food-providers/package.json ./packages/food-providers/

# Install all dependencies
RUN pnpm install --frozen-lockfile

# Copy source code and prisma
COPY packages/ ./packages/
COPY apps/api/ ./apps/api/

# Generate Prisma client
RUN pnpm --filter @rebuild-up/api exec prisma generate

# Build shared packages first, then the API
RUN pnpm --filter @rebuild-up/api... run build

# ── Stage 2: Production ──────────────────────────────────────────
FROM node:20-alpine AS production

RUN apk add --no-cache openssl libc6-compat poppler-utils tesseract-ocr tesseract-ocr-data-eng

# Security: non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

WORKDIR /app

# Copy built artifacts and dependencies from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

USER nestjs

WORKDIR /app/apps/api

CMD ["node", "dist/src/main.js"]
