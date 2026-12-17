FROM node:24-alpine
WORKDIR /app
RUN mkdir data && chown node data
COPY server.mjs .
USER node
CMD ["node", "server.mjs"]
