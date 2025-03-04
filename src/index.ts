import express from 'express';
import createServer from './createServer';

const app = express();

// Add JSON body parser middleware
app.use(express.json());

async function main() {
  const server = await createServer();
  await server.start();

  process.on('SIGTERM', async () => {
    await server.stop();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    await server.stop();
    process.exit(0);
  });
}

main();