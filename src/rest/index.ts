import type { Express } from 'express';
import healthRouter from './health';
import sessionRouter from './login';

export default function installRest(app: Express) {
    app.use("/api/health", healthRouter);
    app.use("/api/auth", sessionRouter);
}