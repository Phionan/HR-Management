# Builds the frontend, then serves it and the PHP API from one Apache container.
# The frontend is at / and the API at /api, so no CORS setup is needed.

FROM node:20-alpine AS frontend
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ENV VITE_API_URL=/api
RUN npm run build

FROM php:8.3-apache
# pdo_sqlite and mbstring are included in the official PHP image.

COPY deploy/apache.conf /etc/apache2/sites-available/000-default.conf
COPY deploy/start.sh /usr/local/bin/start.sh
# Some hosts, such as Hugging Face Spaces, run the container as a non-root user,
# so Apache's runtime folders and the data folder must be writable by any user.
RUN sed -i 's/^Listen 80$/Listen ${PORT}/' /etc/apache2/ports.conf \
    && echo 'ServerName localhost' > /etc/apache2/conf-enabled/servername.conf \
    && sed -i 's/\r$//' /usr/local/bin/start.sh \
    && chmod +x /usr/local/bin/start.sh \
    && mkdir -p /data \
    && chmod 777 /data /var/run/apache2 /var/lock/apache2 /var/log/apache2

COPY backend/ /var/www/backend/
RUN rm -rf /var/www/backend/data
COPY --from=frontend /app/dist/ /var/www/html/

# DATA_DIR holds the database and the sign-in key; mount a persistent volume here.
ENV APP_ENV=production \
    DATA_DIR=/data \
    PORT=8080

EXPOSE 8080
CMD ["start.sh"]
