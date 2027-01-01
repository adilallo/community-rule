# Production image: Next.js standalone output + Prisma, packaged for Cloudron.
# Build / push:  ./scripts/docker-release.sh
# Install:       cloudron install    (reads CloudronManifest.json from repo root)
# See docs/guides/ops-backend-deploy.md §9.

FROM node:22.24.0-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
# Copy the Prisma schema so the project's `postinstall` (which runs
# `prisma generate`) succeeds during install.
COPY prisma ./prisma
# Keep optional packages enabled for SWC, Tailwind and Lightning CSS.
RUN --mount=type=tmpfs,target=/root/.npm \
  npm ci --engine-strict --no-audit --no-fund \
  && node -e "require('lightningcss'); require('@tailwindcss/oxide')"

# The standalone trace omits the migration CLI. Copy its locked dependency
# tree separately so migrations and client generation use the same install.
RUN npm query '#prisma, #prisma *' | node -e '\
  const fs = require("node:fs"); \
  for (const { location } of JSON.parse(fs.readFileSync(0))) \
    fs.cpSync(location, "/opt/migrate/" + location, { recursive: true });'

FROM deps AS builder
COPY . .
RUN NODE_OPTIONS="--max-old-space-size=4096" npm run build
# Standalone output omits TS sources the seed imports; bundle seed + JSON paths
# so `node prisma/seed.bundle.cjs` works in the slim runner (no tsx/lib/ tree).
RUN ./node_modules/.bin/esbuild prisma/seed.ts \
  --bundle --platform=node --format=cjs \
  --outfile=prisma/seed.bundle.cjs \
  --external:@prisma/client
RUN ./node_modules/.bin/esbuild scripts/prune-sessions.ts \
  --bundle --platform=node --format=cjs \
  --outfile=prune-expired.bundle.cjs \
  --external:@prisma/client
RUN ./node_modules/.bin/esbuild scripts/list-files-without-record.ts \
  --bundle --platform=node --format=cjs \
  --outfile=list-files-without-record.bundle.cjs \
  --external:@prisma/client
# Makes one PDF, for the app or the hourly job. It reads the fonts in public/
# from where it runs and takes sharp from the standalone server. The alias
# stands in for data.trie, a file a bundle does not have.
RUN ./node_modules/.bin/esbuild scripts/make-rule-pdf.ts \
  --bundle --platform=node --format=cjs \
  --outfile=make-rule-pdf.bundle.cjs \
  --alias:#binary-trie=./node_modules/unicode-properties/binaryTrie.browser.js \
  --external:sharp
# It looks for the bundle above in the folder it runs in.
RUN ./node_modules/.bin/esbuild scripts/send-rule-follow-up.ts \
  --bundle --platform=node --format=cjs \
  --outfile=follow-up-mail.bundle.cjs \
  --banner:js="process.chdir(__dirname);" \
  --external:@prisma/client
RUN ./node_modules/.bin/esbuild scripts/seed-team-rule.ts \
  --bundle --platform=node --format=cjs \
  --outfile=team-rule.bundle.cjs \
  --external:@prisma/client
RUN ./node_modules/.bin/esbuild scripts/load-places.ts \
  --bundle --platform=node --format=cjs \
  --outfile=load-places.bundle.cjs \
  --external:@prisma/client
RUN ./node_modules/.bin/esbuild scripts/match-places.ts \
  --bundle --platform=node --format=cjs \
  --outfile=match-places.bundle.cjs \
  --external:@prisma/client
RUN ./node_modules/.bin/esbuild scripts/import-old-rules.ts \
  --bundle --platform=node --format=cjs \
  --outfile=import-old-rules.bundle.cjs \
  --external:@prisma/client

FROM base AS runner
# openssl: Prisma engines. gosu: privilege drop in start.sh after chown.
RUN apt-get update -y && apt-get install -y openssl gosu && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
# The system's allocator holds on to what each thread has freed. These two
# keep memory low while PDFs are made, in the app and in the scheduled jobs.
ENV MALLOC_ARENA_MAX=2
ENV MALLOC_MMAP_THRESHOLD_=131072
# This is also how many pictures the app resizes at a time. More need a larger
# server. With only one, files and pages wait for each picture.
ENV UV_THREADPOOL_SIZE=2

# Reuse the `node` user (uid/gid 1000) shipped in the base image.
# Cloudron's localstorage addon mounts /app/data with root:root ownership at
# runtime; start.sh chowns it to node:node before dropping privileges.

COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/prisma ./prisma
COPY --from=builder --chown=node:node /app/prune-expired.bundle.cjs ./prune-expired.bundle.cjs
COPY --from=builder --chown=node:node /app/list-files-without-record.bundle.cjs ./list-files-without-record.bundle.cjs
COPY --from=builder --chown=node:node /app/make-rule-pdf.bundle.cjs ./make-rule-pdf.bundle.cjs
COPY --from=builder --chown=node:node /app/follow-up-mail.bundle.cjs ./follow-up-mail.bundle.cjs
COPY --from=builder --chown=node:node /app/team-rule.bundle.cjs ./team-rule.bundle.cjs
COPY --from=builder --chown=node:node /app/load-places.bundle.cjs ./load-places.bundle.cjs
COPY --from=builder --chown=node:node /app/match-places.bundle.cjs ./match-places.bundle.cjs
COPY --from=builder --chown=node:node /app/import-old-rules.bundle.cjs ./import-old-rules.bundle.cjs
# Facet/template seed JSON — NOT under /app/data (localstorage mount overlays that).
COPY --from=builder --chown=node:node /app/data ./seed-data
ENV SEED_DATA_DIR=/app/seed-data

COPY --from=deps /opt/migrate /opt/migrate
RUN ln -s /opt/migrate/node_modules/prisma/build/index.js /usr/local/bin/prisma \
  && node -e '\
    const cli = require("/opt/migrate/node_modules/prisma/package.json"); \
    const { Prisma } = require("@prisma/client"); \
    require("node:assert/strict").equal(cli.version, Prisma.prismaVersion.client);'

# Cloudron's runtime rootfs is read-only except /tmp, /run, /app/data.
# Resized pictures are written to .next/cache; redirect that path to
# /tmp/next-cache via a baked-in symlink so writes land on a writable mount
# at runtime.
RUN mkdir -p .next && ln -sfn /tmp/next-cache .next/cache

COPY --chown=node:node scripts/start.sh /start.sh
RUN chmod +x /start.sh

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
CMD ["/start.sh"]
