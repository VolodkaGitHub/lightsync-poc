# One image recipe for every NestJS service: gateway, outage, schedule, planner, research.
# Build with:  docker build -f services/Dockerfile --build-arg SERVICE=gateway .
# On Railway the SERVICE variable of each service is passed as this build argument.
FROM node:24-alpine AS build
ARG SERVICE
RUN test -n "$SERVICE" || (echo "SERVICE build argument is required" && false)
WORKDIR /repo
RUN npm install -g pnpm@11.16.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json jest.preset.js ./
COPY packages ./packages
COPY services ./services
RUN pnpm install --frozen-lockfile --filter "./packages/**" --filter "./services/**"
RUN pnpm --filter @lightsync/contracts build && pnpm --filter "./services/${SERVICE}" build

FROM node:24-alpine
ARG SERVICE
ENV NODE_ENV=production SERVICE=${SERVICE}
WORKDIR /repo
COPY --from=build /repo /repo
USER node
CMD ["sh", "-c", "node services/${SERVICE}/dist/main.js"]
