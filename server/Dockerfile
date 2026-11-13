FROM node:20-slim

RUN apt-get update -y && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev

COPY prisma ./prisma/
RUN npx prisma generate

COPY . .

RUN mkdir -p /app/assets/images /app/prisma

EXPOSE 5000

CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]