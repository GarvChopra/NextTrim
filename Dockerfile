FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY server.mjs film-scores.mjs razorpay.mjs providers.mjs accounts.mjs database.mjs supabase-root-2021.crt payments.mjs identity.mjs migrate.mjs ./
COPY tools/caption-process.mjs tools/caption-worker.py ./tools/
COPY public/ ./public/
USER node
# Check the packaged server as the runtime user without connecting to production.
RUN RENDER_EXTERNAL_HOSTNAME=build.invalid PORT=4180 node --input-type=module -e "\
  await import('./tools/caption-process.mjs'); \
  await import('./server.mjs'); \
  const res = await fetch('http://127.0.0.1:4180/health', {signal: AbortSignal.timeout(5000)}); \
  if (!res.ok || !(await res.json()).previewOnly) throw Error('Container startup check failed'); \
  process.exit(0)"
CMD ["node", "server.mjs"]
