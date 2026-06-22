import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    await mongoose.connect(
        process.env.MONGODB_CONNECTION_STRING,
    );
    console.log("Connected to MongoDB");
} catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
    }
};