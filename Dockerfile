# BRAZ: API + React app (UI em / na porta 3000)
FROM node:20-alpine

WORKDIR /app

# API: deps + código
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server.js ./
COPY routes/ ./routes/
COPY models/ ./models/
COPY lib/ ./lib/
COPY scripts/ ./scripts/
COPY public/ ./public/

# Client React: copiar tudo exceto node_modules/dist (via .dockerignore) e buildar
COPY client/ ./client/
WORKDIR /app/client
RUN npm install && npm run build

# Garantir que o build exista
RUN test -f dist/index.html && test -d dist/assets || (echo "React build failed" && exit 1)

WORKDIR /app
EXPOSE 3000
CMD ["node", "server.js"]
