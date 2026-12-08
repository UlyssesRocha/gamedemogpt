FROM node:22-alpine
WORKDIR /app
COPY . .
ENV NODE_ENV=production
ENV PORT=8000
EXPOSE 8000
USER node
CMD ["node","server.mjs"]
