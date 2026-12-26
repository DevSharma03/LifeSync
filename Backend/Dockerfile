FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
USER node
EXPOSE 5000
HEALTHCHECK CMD wget -qO- http://localhost:${PORT:-5000}/health || exit 1
CMD ["node", "src/server.js"]
