import type { Express } from 'express';
import healthRouter from './health';
import siteRouter from './site';
import machineRouter from './machine';
import userRouter from './user';
import kpiRouter from './kpi';
import { requireAuthentication } from '../core/auth';
import serviceRouter from './service';


/**
 * @swagger
 * components:
 *  securitySchemes:
 *    bearerAuth: # arbitrary name for the security scheme
 *      type: http
 *      scheme: bearer
 *      bearerFormat: JWT # optional, arbitrary value for documentation purposes
 */
export default function installRest(app: Express) {
    app.use("/api/health", healthRouter);
    app.use("/api/sites", requireAuthentication, siteRouter);
    app.use("/api/machines", requireAuthentication, machineRouter);
    app.use('/api/services', requireAuthentication, serviceRouter);
    app.use("/api/users", userRouter);
    app.use("/api/kpi", requireAuthentication, kpiRouter);
}
