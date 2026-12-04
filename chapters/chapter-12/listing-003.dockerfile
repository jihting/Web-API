FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src/ ./src/
COPY openapi.yaml ./
EXPOSE 3000
USER node
CMD ["node", "src/index.js"]
