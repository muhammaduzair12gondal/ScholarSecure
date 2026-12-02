import dotenv from 'dotenv';
dotenv.config({ path: new URL('./.env', import.meta.url) });
import app from './app.js';
import { connectDatabase } from './database.js';

const PORT = process.env.PORT || 5000;

connectDatabase()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`ScholarSecure API listening on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  });
