import { app } from './app.js';
import { env } from './config/env.js';
import { prisma } from './infrastructure/database/client.js';
const server = app.listen(env.PORT, () => console.info(`CrediCV API listening on port ${env.PORT}`));
let closing = false;
async function shutdown(signal: string) { if (closing) return; closing = true; console.info(`Received ${signal}; shutting down.`); server.close(async () => { await prisma.$disconnect(); process.exit(0); }); setTimeout(() => process.exit(1), 10_000).unref(); }
process.on('SIGINT', () => void shutdown('SIGINT')); process.on('SIGTERM', () => void shutdown('SIGTERM'));
