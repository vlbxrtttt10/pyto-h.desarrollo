# Simulador de sensores/PLC: envia lecturas periodicas a la API de Aleri
FROM node:22-alpine

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund

COPY simulate.js ./

USER node

CMD ["node", "simulate.js"]
