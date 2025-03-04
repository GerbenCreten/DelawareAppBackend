import express from 'express';
import type { Express } from 'express';
// import { initializeData, shutdownData } from './data';
// import installMiddlewares from './core/installMiddlewares';
import installRest from './rest';
// import { getLogger } from './core/logging';
import config from 'config';

export interface Server {
  getApp(): Express;
  start(): Promise<void>;
  stop(): Promise<void>;
}

export default async function createServer(): Promise<Server> {
  const app: Express = express();
  // installMiddlewares(app);
  // await initializeData();
  installRest(app);

  return {
    getApp: () => app as Express,
    start: () =>
      new Promise<void>((resolve) => {
        const port = config.get<number>("server.port");
        app.listen(port, () => {
          console.log(`🚀 Server listening on port ${port}`);
          resolve();
        });
      }),
    stop: async () => {
      console.log('👋 Goodbye!');
      app.removeAllListeners();
      // await shutdownData();
    },
  };
}