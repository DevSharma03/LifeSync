import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("❌ MongoDB Connection Failed:", error.message);
    console.error("   Is MongoDB running, and does MONGO_URI in Backend/.env point at it? (Atlas: is your IP allowed?)");
    process.exit(1);
  }
};

export default connectDB;

