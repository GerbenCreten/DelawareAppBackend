import type { Express } from 'express';
import express from 'express'; 
import config from 'config';
import cors from 'cors';
import helmet from 'helmet';
import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import swaggerOptions from '../../swagger.config';
import { loggingMiddleware } from './loggingMiddleware';

const corsOptions = {
  origin: config.get<string[]>('cors.origins'),
  optionsSuccessStatus: 200,
};

export default function installMiddlewares(app: Express) {
  const swaggerSpec = swaggerJSDoc(swaggerOptions);
  app.use(cors(corsOptions));
  app.use(helmet());
  app.use(loggingMiddleware);
  app.use(express.json()); 
  app.use("/swagger", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}
