FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack pnpm@11.24.0 install --frozen-lockfile --prod
COPY src/ src/
USER node
CMD ["node", "src/index.js"]
