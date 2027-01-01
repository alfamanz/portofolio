// Vercel serverless entry. Every /api/* request lands here and is handled by
// the same app the local server uses, so the contract stays identical.
import { createApp } from '../src/app.js';

export default createApp();
