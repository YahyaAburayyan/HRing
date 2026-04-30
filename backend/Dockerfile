FROM node:20-bullseye-slim

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev

# Generate Prisma client before copying full source
COPY prisma ./prisma
RUN npx prisma generate

COPY src ./src

EXPOSE 3000

CMD ["node", "src/index.js"]
