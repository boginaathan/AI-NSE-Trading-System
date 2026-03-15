# Stage 1: Build Angular app
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build:prod

# Stage 2: Serve with Nginx
FROM nginx:alpine

COPY --from=builder /app/dist/ai-nse-trading-dashboard/browser /usr/share/nginx/html

# Nginx config for Angular SPA routing
RUN echo 'server { \
  listen 80; \
  root /usr/share/nginx/html; \
  index index.html; \
  location / { try_files $uri $uri/ /index.html; } \
  location /api/ { proxy_pass http://node-backend:3000/api/; } \
}' > /etc/nginx/conf.d/default.conf

EXPOSE 80
