import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.ts';
import { errorHandler } from './middleware/error-handler.ts';
import { notFound } from './middleware/not-found.ts';
import { adminRouter } from './modules/admin/admin.routes.ts';
import { authRouter } from './modules/auth/auth.routes.ts';
import { dashboardRouter } from './modules/dashboard/dashboard.routes.ts';
import { eventsRouter } from './modules/events/events.routes.ts';
import { organizerRouter } from './modules/events/organizer.routes.ts';
import { ordersRouter } from './modules/orders/orders.routes.ts';
import { paymentsRouter } from './modules/payments/payments.routes.ts';
import { usersRouter } from './modules/users/users.routes.ts';

export function createApp(): express.Express {
    const app = express();
    app.set('trust proxy', 1);

    const allowedOrigins =
        env.NODE_ENV === 'development'
            ? [env.CLIENT_URL, 'http://localhost:3000', 'http://127.0.0.1:3000']
            : [env.CLIENT_URL];

    app.use(
        helmet({
            crossOriginResourcePolicy: { policy: 'cross-origin' },
        }),
    );
    app.use(
        cors({
            origin: allowedOrigins,
            allowedHeaders: ['Authorization', 'Content-Type'],
        }),
    );
    app.use(express.json({ limit: '100kb' }));

    app.get('/api/health', (_req, res) => {
        res.json({ status: 'ok' });
    });

    app.use('/api/auth', authRouter);
    app.use('/api/users', usersRouter);
    app.use('/api/events', eventsRouter);
    app.use('/api/organizer', organizerRouter);
    app.use('/api/orders', ordersRouter);
    app.use('/api/payments', paymentsRouter);
    app.use('/api/dashboard', dashboardRouter);
    app.use('/api/admin', adminRouter);

    app.use(notFound);
    app.use(errorHandler);

    return app;
}

export const app = createApp();
