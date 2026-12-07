FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY Réseau/package.json Réseau/package-lock.json ./
RUN npm ci --omit=dev

COPY Réseau/src ./src
COPY Réseau/proto ./proto

USER node
EXPOSE 3001 50051
CMD ["node", "src/startServers.js"]
