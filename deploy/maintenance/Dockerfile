FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node job.mjs run.mjs ./
USER node
CMD ["node", "run.mjs"]
