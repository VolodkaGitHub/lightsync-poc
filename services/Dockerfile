# One image recipe for the NestJS services: gateway, outage, schedule, planner, research.
# SERVICE is one service ("gateway") or a comma-separated list
# ("outage-service,schedule-service,planner-service") that shares one container but still runs
# every service as its own process. Build:
#   docker build -f services/Dockerfile --build-arg SERVICE=gateway .
# On Railway the SERVICE variable of each service is passed as this build argument.
FROM node:24-alpine AS build
ARG SERVICE
RUN test -n "$SERVICE" || (echo "SERVICE build argument is required" && false)
WORKDIR /repo
RUN npm install -g pnpm@11.16.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json jest.preset.js ./
COPY packages ./packages
COPY services ./services
COPY scripts ./scripts
RUN pnpm install --frozen-lockfile --filter "./packages/**" --filter "./services/**"
RUN pnpm --filter @lightsync/contracts build && \
    for s in $(echo "$SERVICE" | tr ',' ' '); do pnpm --filter "./services/$s" build || exit 1; done

FROM node:24-alpine
ARG SERVICE
ENV NODE_ENV=production SERVICE=${SERVICE}
WORKDIR /repo
COPY --from=build /repo /repo
USER node
CMD ["node", "scripts/run-services.mjs"]
