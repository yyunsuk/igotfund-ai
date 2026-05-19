# ==============================================================================
# igotfund-ai-solo — Staging Dockerfile
# Multi-stage build → Next.js 15 standalone output
# ==============================================================================

# ============== Build Stage ==============
FROM node:20-alpine AS builder

WORKDIR /app

# pnpm pinned to 10.14.0 (matches local + pnpm-lock)
RUN corepack enable && corepack prepare pnpm@10.14.0 --activate

# Install dependencies first (better layer caching)
COPY package.json pnpm-lock.yaml ./
COPY prisma ./prisma/
RUN pnpm install --frozen-lockfile

# Copy source
COPY . .

# Generate Prisma client
RUN pnpm prisma generate

ENV NEXT_TELEMETRY_DISABLED=1

# Build-time env (Next.js inlines NEXT_PUBLIC_* at build)
ARG NEXT_PUBLIC_APP_NAME
ARG AUTH_SECRET
ARG AUTH_TRUST_HOST
ARG DATABASE_URL
ENV NEXT_PUBLIC_APP_NAME=${NEXT_PUBLIC_APP_NAME}
ENV AUTH_SECRET=${AUTH_SECRET}
ENV AUTH_TRUST_HOST=${AUTH_TRUST_HOST}
ENV DATABASE_URL=${DATABASE_URL}

ARG GIT_SHA=unknown
ARG BUILD_TIME=unknown

# stg server는 메모리 여유분 적음 — V8 heap 8GB
ENV NODE_OPTIONS="--max-old-space-size=8192"
RUN echo "Build: commit=${GIT_SHA} time=${BUILD_TIME}" > /app/.build-info && pnpm build

# ============== Production Stage ==============
FROM node:20-alpine AS runner

WORKDIR /app

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

# Standalone output (minimal node_modules bundled by Next.js)
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
# prisma schema kept for `prisma db push` at deploy time
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma

USER nextjs

ARG GIT_SHA=unknown
ARG BUILD_TIME=unknown
LABEL igotfund.git.sha="$GIT_SHA" igotfund.build.time="$BUILD_TIME"

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=4321
ENV HOSTNAME="0.0.0.0"

EXPOSE 4321

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:4321/api/health || exit 1

CMD ["node", "server.js"]
