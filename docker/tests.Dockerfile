# Test runner image. Same Playwright version as package.json, so browsers and fonts are
# identical locally (in Docker) and in CI. That is what makes screenshot baselines portable.
FROM mcr.microsoft.com/playwright:v1.66.1-noble

WORKDIR /app
ENV CI_IMAGE=1 \
    HOME=/tmp \
    npm_config_update_notifier=false

COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund

COPY . .

# Runs as the invoking host user (see docker-compose.yml) so reports/ stays user-owned.
CMD ["npx", "playwright", "test"]
