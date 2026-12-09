FROM node:24-alpine AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY index.html postcss.config.js tailwind.config.js tsconfig*.json vite.config.ts ./
COPY src/ ./src/
COPY public/ ./public/
COPY demo/ ./demo/
RUN npm run build

FROM node:24-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production \
    DEMO_HOST=0.0.0.0 \
    PORT=4180

COPY --from=build /app/dist ./dist
COPY --from=build /app/demo ./demo
COPY --from=build /app/node_modules/@spelling-creator/spellophone ./node_modules/@spelling-creator/spellophone

USER node
EXPOSE 4180
CMD ["node", "demo/start.mjs"]
