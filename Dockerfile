# Dockerfile for the Paniisan IPL development environment.
# Source code is bind-mounted by docker-compose.yml for live reloading.

FROM node:20-alpine

WORKDIR /app

# Keep dependency installation cached until the lockfile changes.
COPY package.json package-lock.json ./
RUN npm ci

# Include the source so the image can also start outside Compose.
COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]