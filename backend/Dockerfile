FROM node:20-alpine

LABEL maintainer="RiskHospital <admin@hopital-fann.sn>"
LABEL description="RiskHospital API Backend - Hôpital de Fann"

WORKDIR /app

# Install dependencies first (cache layer)
COPY package.json ./
RUN npm install --production && npm cache clean --force

# Copy application files
COPY . .

# Create data volume directory
RUN mkdir -p /data && chown -R node:node /data /app

# Use non-root user
USER node

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:3001/health || exit 1

CMD ["node", "server.js"]
