import "dotenv/config";
import { createApp } from "./app.js";
import { prisma } from "./utils/prisma.js";

const port = Number(process.env.PORT) || 5001;
const app = createApp();

const server = app.listen(port, () => {
  console.log(`FarmGrid API listening on http://localhost:${port}`);
});

const shutdown = async () => {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
