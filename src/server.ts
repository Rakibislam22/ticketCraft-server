import { app } from './app.ts';
import { env } from './config/env.ts';
import { connectDb } from './db/connect.ts';
import { startExpiryJob } from './jobs/expire-orders.ts';

async function start(): Promise<void> {
  await connectDb();
  startExpiryJob();
  app.listen(env.PORT, () => {
    console.log(`Server listening on port ${env.PORT}`);
  });
}

start().catch((err: unknown) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
