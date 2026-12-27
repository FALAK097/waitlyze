# Stage 1: Install dependencies
FROM node:24-alpine AS deps
WORKDIR /app
RUN npm install -g pnpm --force
COPY package.json pnpm-lock.yaml ./
RUN pnpm install

# Stage 2: Build application
FROM node:24-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build

# Stage 3: Run application
FROM node:24-alpine AS runner
WORKDIR /app
COPY --from=builder /app/package.json ./
COPY --from=builder /app/next.config.mjs ./
COPY --from=builder /app/wrangler.jsonc ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next

EXPOSE 3000
CMD ["node_modules/.bin/next", "start"]
