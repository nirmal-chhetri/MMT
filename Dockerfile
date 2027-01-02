FROM node:24-alpine AS builder
WORKDIR /src
COPY . .
ARG MMT_PUBLIC_URL=https://mmt.invalid
RUN node scripts/build.mjs --base-url "${MMT_PUBLIC_URL}"

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /src/dist /usr/share/nginx/html
EXPOSE 8080
