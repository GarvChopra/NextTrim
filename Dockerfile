FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY server.mjs providers.mjs ./
COPY public/ ./public/
USER node
CMD ["node", "server.mjs"]
