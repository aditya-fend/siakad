FROM node:22-bookworm-slim

WORKDIR /app
RUN npm install -g prisma@6.19.3

COPY api/prisma/schema.prisma ./prisma/schema.prisma

CMD ["prisma", "db", "push", "--skip-generate", "--schema", "prisma/schema.prisma"]
