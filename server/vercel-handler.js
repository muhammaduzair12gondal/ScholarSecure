import app from './app.js';
import { connectDatabase } from './database.js';

export async function vercelHandler(req, res) {
  try {
    await connectDatabase();
    return app(req, res);
  } catch (error) {
    console.error('ScholarSecure API initialization failed:', error.name);
    return res.status(503).json({ message: 'The service is temporarily unavailable. Please try again shortly.' });
  }
}
