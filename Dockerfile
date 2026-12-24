# Production Dockerfile for Campus Cupid 2.0 (Next.js + Socket.IO + PostgreSQL)
FROM node:22-alpine AS base
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps || npm install

COPY . .

# Switch Prisma schema to PostgreSQL for cloud production builds
RUN cp prisma/schema.postgresql.prisma prisma/schema.prisma
RUN npx prisma generate
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["sh", "-c", "npx prisma db push --schema=prisma/schema.prisma --skip-generate && node dist/server.cjs"]
