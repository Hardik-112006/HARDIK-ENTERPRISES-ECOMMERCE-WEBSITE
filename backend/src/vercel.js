// Vercel entry point: exports the Express app instead of listening on a port.
// Local development still uses server.js.
import { createApp } from './app.js';

const app = createApp();

// Requests arrive through Vercel's proxy, so read the visitor's IP from it.
// Without this, rate limits would be shared by all visitors.
app.set('trust proxy', 1);

export default app;
