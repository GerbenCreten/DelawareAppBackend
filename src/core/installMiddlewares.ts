import type { Express } from 'express';
import bodyParser from 'body-parser';
import config from 'config';
import cors from 'cors';
import { loggingMiddleware } from './loggingMiddleware';

const corsOptions = {
  origin: config.get<string[]>('cors.origins'),
  optionsSuccessStatus: 200,
};

export default function installMiddlewares(app: Express) {
  app.use(cors(corsOptions));
  app.use(loggingMiddleware);
  app.use(bodyParser.json());
}
 