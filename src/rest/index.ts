import type { Express } from 'express';
import healthRouter from './health';
import siteRouter from './site';
import machineRouter from './machine';
import userRouter from './user';
import { requireAuthentication } from '../core/auth';
import serviceRouter from './service';

export default function installRest(app: Express) {
    app.use("/api/health", healthRouter);
    app.use("/api/sites", requireAuthentication, siteRouter);
    app.use("/api/machines", requireAuthentication, machineRouter);
    app.use('/api/services', requireAuthentication, serviceRouter);
    app.use("/api/users", userRouter);
}
