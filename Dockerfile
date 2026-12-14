FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app
# morgan escribe access-<fecha>.log en /app: el usuario node tiene que poder crear archivos ahí.
RUN chown node:node /app


COPY package*.json ./
RUN npm ci --omit=dev


# Se copia solo lo que la app necesita para correr (sin tests, docs, .env ni logs).
COPY app.js server.js ./
COPY src ./src
COPY scripts ./scripts


USER node


ENV PORT=3000
EXPOSE 3000


HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:${PORT}/health || exit 1


CMD ["node", "server.js"]
