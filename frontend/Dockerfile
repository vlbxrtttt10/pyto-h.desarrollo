# syntax=docker/dockerfile:1
#
# Imagen del frontend de Aleri: compila la SPA con Node y la sirve con Nginx.
# El mismo Nginx hace de puerta de entrada: /api va al backend y /app a Reverb,
# asi el navegador habla con un solo origen (sin problemas de CORS ni puertos).

# ---------- Etapa 1: compilacion ----------
FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# Por defecto la API y los WebSockets usan el mismo origen que la pagina
ARG VITE_API_URL=/api
ARG VITE_REVERB_APP_KEY=72d2f08c77405800ae26
ARG VITE_REVERB_HOST=
ARG VITE_REVERB_PORT=
ARG VITE_REVERB_SCHEME=
ENV VITE_API_URL=$VITE_API_URL \
    VITE_REVERB_APP_KEY=$VITE_REVERB_APP_KEY \
    VITE_REVERB_HOST=$VITE_REVERB_HOST \
    VITE_REVERB_PORT=$VITE_REVERB_PORT \
    VITE_REVERB_SCHEME=$VITE_REVERB_SCHEME

RUN npm run build


# ---------- Etapa 2: servidor web ----------
# Variante "unprivileged": Nginx corre sin root y escucha en el puerto 8080
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://127.0.0.1:8080/healthz > /dev/null || exit 1
