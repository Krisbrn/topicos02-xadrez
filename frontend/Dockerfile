# Stage 1: Build de produção da SPA Angular 22
FROM node:24-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Nginx servindo estáticos + proxy reverso /api/ -> Backend Quarkus
FROM nginx:1.27-alpine

# Upstream padrão para teste local com backend no host; em Docker Compose/VPS usar "backend:8080"
ENV API_UPSTREAM=host.docker.internal:8080
ENV NGINX_ENVSUBST_FILTER="^API_UPSTREAM$"

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist/atividade2/browser /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO- http://127.0.0.1/ > /dev/null || exit 1
