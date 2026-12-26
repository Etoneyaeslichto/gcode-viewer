FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && mkdir -p /var/lib/naryady && chown node:node /var/lib/naryady
COPY server.mjs orders.mjs ./
USER node
CMD ["node","server.mjs"]
