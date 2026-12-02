import app from '../server/app.js';
import { connectDatabase } from '../server/database.js';

export default async function handler(req, res) {
  try {
    await connectDatabase();
    return app(req, res);
  } catch (error) {
    console.error('ScholarSecure API initialization failed:', error.name);
    return res.status(503).json({ message: 'The service is temporarily unavailable. Please try again shortly.' });
  }
}
