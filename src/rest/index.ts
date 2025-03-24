import type { Express } from 'express';
import healthRouter from './health';
import siteRouter from './site';
import machineRouter from './machine';
import userRouter from './user';
import kpiRouter from './kpi';
import { requireAuthentication } from '../core/auth';

export default function installRest(app: Express) {
    app.use("/api/health", healthRouter);
    app.use("/api/sites", requireAuthentication, siteRouter);
    app.use("/api/machines", requireAuthentication, machineRouter);
    app.use("/api/users", userRouter);
    app.use("/api/kpi", requireAuthentication, kpiRouter);
}
