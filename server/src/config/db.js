import mongoose from "mongoose";

const CONNECT_ATTEMPTS = 15;
const CONNECT_DELAY_MS = 2000;

/**
 * Inventory updates will use a MongoDB transaction (quantity change + history
 * insert) and a conditional findOneAndUpdate so stock cannot go negative.
 * That requires a replica set. docker-compose starts MongoDB as rs0.
 */
export async function connectDb() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI is not set");
  }

  mongoose.set("strictQuery", true);

  for (let attempt = 1; attempt <= CONNECT_ATTEMPTS; attempt += 1) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
      console.log("MongoDB connected");
      return;
    } catch (error) {
      console.error(`MongoDB connection attempt ${attempt} failed: ${error.message}`);
      if (attempt === CONNECT_ATTEMPTS) {
        console.error("MongoDB is unavailable. /api/health will report the database as disconnected.");
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, CONNECT_DELAY_MS));
    }
  }
}

export function getDbState() {
  return mongoose.connection.readyState === 1 ? "connected" : "disconnected";
}
