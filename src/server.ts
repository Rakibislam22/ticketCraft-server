import { app } from './app.ts';
import { env } from './config/env.ts';
import { connectDb } from './db/connect.ts';

async function start(): Promise<void> {
  await connectDb();
  app.listen(env.PORT, () => {
    console.log(`Server listening on port ${env.PORT}`);
  });
}

start().catch((err: unknown) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
