# Multi-stage production image for Rare Oud (Next.js 15 standalone + Prisma + WA worker).
# Runs as non-root user `nextjs` (uid 1001).
# No apt-get in any stage — avoids flaky Debian mirrors on some hosts.

FROM node:20-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
# The studio's cut-out engine runs on the CPU: no CUDA libraries.
ENV ONNXRUNTIME_NODE_INSTALL_CUDA=skip
ARG NPM_REGISTRY=https://registry.npmjs.org
RUN npm config set registry "$NPM_REGISTRY" \
  && npm config set fetch-retries 8 \
  && npm config set fetch-retry-mintimeout 20000 \
  && npm config set fetch-retry-maxtimeout 300000 \
  && npm config set fetch-timeout 600000 \
  && npm ci --no-audit --no-fund

FROM node:20-bookworm-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ARG DATABASE_URL=postgresql://rareoud:rareoud@postgres:5432/rareoud?schema=public
ENV DATABASE_URL=$DATABASE_URL
ARG SITE_URL=https://rareoud.com
ARG SECURITY_EMAIL=security@rareoud.com
ARG NEXT_PUBLIC_SITE_URL=https://rareoud.com
ARG GIT_SHA=unknown
ARG BUILD_TIME=unknown
ENV SITE_URL=$SITE_URL
ENV SECURITY_EMAIL=$SECURITY_EMAIL
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV RO_GIT_SHA=$GIT_SHA
ENV RO_BUILD_TIME=$BUILD_TIME
ENV GIT_SHA=$GIT_SHA
ENV BUILD_TIME=$BUILD_TIME
RUN npx prisma generate
# Piece studio: the cut-out model, pinned and checksummed (scripts/fetch-models.mjs).
RUN node scripts/fetch-models.mjs
RUN npm run build
# Keep tsx for the WhatsApp worker entry (TypeScript). Prune other devDeps.
RUN npm prune --omit=dev \
  && npm install tsx@4.19.3 --save-prod --no-audit --no-fund \
  && test -f node_modules/tsx/dist/cli.mjs
# Only the Linux x64 build of the cut-out engine is needed in the image.
RUN find node_modules/onnxruntime-node/bin -mindepth 2 -maxdepth 2 -type d ! -name linux -exec rm -rf {} + \
  && find node_modules/onnxruntime-node/bin -mindepth 3 -maxdepth 3 -type d -path "*/linux/*" ! -name x64 -exec rm -rf {} +

FROM node:20-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# Echoed on /api/health; also baked into the Next build via builder ENVs.
ARG GIT_SHA=unknown
ARG BUILD_TIME=unknown
ENV RO_GIT_SHA=$GIT_SHA
ENV RO_BUILD_TIME=$BUILD_TIME
ENV GIT_SHA=$GIT_SHA
ENV BUILD_TIME=$BUILD_TIME

# WA-W2: ffmpeg required for voice-note → ogg/opus PTT in the WhatsApp worker
# (same image as web). Exception to the “no apt-get” preference for this package only.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg \
  && rm -rf /var/lib/apt/lists/* \
  && ffmpeg -version >/dev/null

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/worker ./worker
COPY --from=builder /app/lib ./lib
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.models ./.models

RUN mkdir -p /app/public/uploads /app/storage/uploads /app/.wa-auth /app/backups \
  && chown -R nextjs:nodejs /app/public/uploads /app/storage /app/.wa-auth /app/backups /app/node_modules \
  && test -f /app/node_modules/tsx/dist/cli.mjs

USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
