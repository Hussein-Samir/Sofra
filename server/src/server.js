import { createApp } from './app.js';
import { connect } from './db.js';
import { startJobs } from './jobs.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) { console.error('Set a JWT_SECRET of at least 16 characters in server/.env'); process.exit(1); }
await connect();
startJobs();
const port = process.env.PORT || 4000;
createApp().listen(port, () => console.log(`Sofra API listening on http://localhost:${port}`));
