import type { Express } from 'express';
import healthRouter from './health';

export default function installRest(app: Express) {
    app.use("/api/health", healthRouter);
}