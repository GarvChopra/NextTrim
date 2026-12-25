FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg fonts-dejavu-core && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY server.mjs film-scores.mjs providers.mjs accounts.mjs database.mjs supabase-root-2021.crt payments.mjs razorpay.mjs identity.mjs migrate.mjs ./
COPY public/ ./public/
USER node
CMD ["node", "server.mjs"]
