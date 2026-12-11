FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack pnpm@11.24.0 install --frozen-lockfile
COPY index.html vite.config.js ./
COPY public/ public/
COPY src/ src/
RUN corepack pnpm@11.24.0 build

FROM nginx:1.28-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/ /usr/share/nginx/html/
