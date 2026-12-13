import app from '@/app';
import { env } from '@/core/config/env';
import { connectDB } from '@/core/db/connect';

const port = Number(process.env.PORT) || 8000;

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port} (stage: ${env.STAGE})`);
  void connectDB().catch(() => {
    // Error is already logged by connectDB; requests will retry on demand.
  });
});
