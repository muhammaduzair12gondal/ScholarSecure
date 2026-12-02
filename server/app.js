import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth.js';
import applicationRoutes from './routes/applications.js';

const app = express();
app.disable('x-powered-by');
// Vercel runs the function behind one trusted proxy. This lets rate-limit
// identify the client IP from X-Forwarded-For without trusting arbitrary hops.
app.set('trust proxy', 1);
app.use(helmet());
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again later.' },
}));
app.use((req, res, next) => {
  if (['POST', 'PATCH'].includes(req.method) && !req.is('application/json')) {
    return res.status(415).json({ message: 'Send an application/json request.' });
  }
  next();
});

app.use('/api/auth', express.json({ limit: '32kb' }), authRoutes);
app.use('/api/applications', applicationRoutes);
app.get('/api/health', (_req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' });
});
app.use('/api', (_req, res) => res.status(404).json({ message: 'Route not found.' }));
app.use((_req, res) => res.status(404).json({ message: 'Route not found.' }));

app.use((error, _req, res, _next) => {
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON request.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Request exceeds the permitted size.' });
  if (error.status === 415) return res.status(415).json({ message: 'Unsupported request encoding.' });
  if (error.name === 'ValidationError') return res.status(400).json({ message: 'Check the submitted fields.' });
  console.error('Request failed:', error.name);
  res.status(500).json({ message: 'An internal server error occurred.' });
});

export default app;
