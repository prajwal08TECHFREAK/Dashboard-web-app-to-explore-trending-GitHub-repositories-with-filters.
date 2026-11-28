// Vercel serverless entry — exposes the same /api routes as the Node server.
import { createApp } from "../server/app.js";

export default createApp();
