# Один контейнер: backend (API) + собранный frontend на одном порту.
# Сборка:  docker build -t ulybka --build-arg VITE_2GIS_MAP_KEY=... .
# Запуск:  docker run -p 8787:8787 -v ulybka-data:/app/backend/data ulybka

FROM node:26-slim AS build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend ./
COPY shared /app/shared
ARG VITE_2GIS_MAP_KEY=""
# Фронтенд ходит в API на том же домене.
ARG VITE_API_URL="/"
ARG VITE_KIDS_API_URL=""
ENV VITE_2GIS_MAP_KEY=$VITE_2GIS_MAP_KEY VITE_API_URL=$VITE_API_URL VITE_KIDS_API_URL=$VITE_KIDS_API_URL
RUN npm run build

FROM node:26-slim
WORKDIR /app/backend
ENV NODE_ENV=production PORT=8787 HOST=0.0.0.0 \
    DATA_DIR=/app/backend/data STATIC_DIR=/app/frontend/dist
# Backend без npm-зависимостей: только Node + общие правила из shared/.
COPY backend /app/backend
COPY shared /app/shared
COPY --from=build /app/frontend/dist /app/frontend/dist
RUN mkdir -p /app/backend/data && chown -R node:node /app/backend/data
USER node
EXPOSE 8787
VOLUME ["/app/backend/data"]
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "--import", "./loader/register.mjs", "--experimental-strip-types", "index.mjs"]
