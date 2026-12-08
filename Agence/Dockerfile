FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY Agence/package.json Agence/package-lock.json ./
RUN npm ci --omit=dev

COPY Agence/src ./src
COPY Réseau/proto ./proto

USER node
ENV GRPC_PROTO_PATH=/app/proto/information.proto
EXPOSE 3000
CMD ["node", "src/index.js"]
