import mongoose from 'mongoose';
export async function connect(uri = process.env.MONGODB_URI) {
  await mongoose.connect(uri);
  await Promise.all(Object.values(mongoose.models).map((m) => m.init())); // build indexes
  return mongoose.connection;
}
export const disconnect = () => mongoose.disconnect();
