# syntax=docker/dockerfile:1

FROM node:24-alpine AS builder
WORKDIR /app

# Copy lockfile if present
COPY package*.json ./
COPY prisma ./prisma

RUN npm ci || npm install
RUN npx prisma generate

COPY tsconfig.json nest-cli.json ./
COPY src ./src

RUN npm run build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
COPY prisma ./prisma

RUN npm ci --omit=dev || npm install --omit=dev
RUN npx prisma generate

COPY --from=builder /app/dist ./dist

EXPOSE 8000
CMD ["node", "dist/main.js"]
