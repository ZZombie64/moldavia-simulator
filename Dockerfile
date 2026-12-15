# Il gioco su Fly.io (vedi docs/fly.md): si costruisce client + server, poi si tiene solo il necessario.
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci
COPY . .
# l'ID dell'app Discord è pubblico (finisce comunque nel browser); il secret NO: sta nei secret di Fly
ARG VITE_DISCORD_CLIENT_ID
ENV VITE_DISCORD_CLIENT_ID=$VITE_DISCORD_CLIENT_ID
RUN npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production SERVER_PORT=8080 DATA_DIR=/data ALLOW_MOCK_AUTH=false
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci --omit=dev -w server && npm cache clean --force
COPY --from=build /app/server/dist server/dist
COPY --from=build /app/client/dist client/dist
EXPOSE 8080
CMD ["node", "server/dist/index.js"]
