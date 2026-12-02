FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_ADMIN_PRODUCT_MANAGEMENT_ENABLED=true
ARG VITE_ADMIN_INVENTORY_ADJUSTMENT_ENABLED=true
ARG VITE_AUTHORIZED_ORDERS_ENABLED=true
ARG VITE_ADMIN_ORDERS_ENABLED=true
ARG VITE_ADMIN_DASHBOARD_ENABLED=true
ARG VITE_ADMIN_PAYMENTS_ENABLED=true
ARG VITE_PROFILE_EDITING_ENABLED=true
ARG VITE_ACCOUNT_SECURITY_FORM_ENABLED=false
RUN npm run build

FROM nginx:alpine
ENV BACKEND_UPSTREAM=backend:8080
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
