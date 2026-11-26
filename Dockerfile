# Build the Vite application once, then use the files in the small Caddy image.
FROM node:20-alpine AS frontend-build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# FastAPI API image. The running container receives all secrets through .env.production.
FROM python:3.13-slim AS api
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY src ./src
COPY files ./files
EXPOSE 8000
CMD ["python", "-m", "uvicorn", "src.components.chat.main:app", "--host", "0.0.0.0", "--port", "8000"]

# Caddy automatically obtains and renews the public TLS certificate for the domain.
FROM caddy:2-alpine AS web
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=frontend-build /app/dist /srv
EXPOSE 80 443
