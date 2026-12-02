import mongoose from 'mongoose';
import Application from './models/Application.js';
import Counter from './models/Counter.js';
import Session from './models/Session.js';
import User from './models/User.js';

let databaseReady;

/** Reuse the MongoDB connection and index initialization in warm serverless instances. */
export function connectDatabase() {
  if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose.connection);
  if (databaseReady) return databaseReady;

  databaseReady = (async () => {
    const uri = process.env.MONGODB_URI;
    const ttl = Number(process.env.JWT_TTL_SECONDS || 7200);
    if (!uri || !/^mongodb(?:\+srv)?:\/\//.test(uri)) {
      throw new Error('MONGODB_URI must contain a MongoDB connection string.');
    }
    if (Buffer.byteLength(process.env.JWT_SECRET || '') < 32 || !Number.isSafeInteger(ttl) || ttl < 1) {
      throw new Error('JWT_SECRET must be at least 32 bytes and JWT_TTL_SECONDS must be a positive integer.');
    }

    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, maxPoolSize: 10 });
    await Promise.all([Application.init(), Counter.init(), Session.init(), User.init()]);

    const [highest] = await Application.aggregate([
      { $match: { appId: /^APP-\d{1,16}$/ } },
      { $project: { number: { $toLong: { $substrBytes: ['$appId', 4, 16] } } } },
      { $group: { _id: null, value: { $max: '$number' } } },
    ]);
    await Counter.updateOne(
      { _id: 'applications' },
      { $max: { value: Math.max(1000, Number(highest?.value || 0)) } },
      { upsert: true },
    );
    return mongoose.connection;
  })().catch((error) => {
    databaseReady = undefined;
    throw error;
  });

  return databaseReady;
}
