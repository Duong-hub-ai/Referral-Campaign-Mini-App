# ---- Build stage -------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
# Generate the Prisma Client from the PostgreSQL schema for containers.
RUN npx prisma generate --schema prisma/schema.postgres.prisma
RUN npm run build

# ---- Runtime stage ------------------------------------------------------
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/package*.json ./

EXPOSE 3001

# Sync the schema on boot (simple alternative to managed migrations for this
# demo project), optionally seed, then start the API.
CMD ["sh", "-c", "npx prisma db push --schema prisma/schema.postgres.prisma --skip-generate && if [ \"$SEED_ON_BOOT\" = \"true\" ]; then npx ts-node prisma/seed.ts || true; fi && node dist/main"]
