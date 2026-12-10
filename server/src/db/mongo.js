import mongoose from "mongoose";

export async function connectMongo(uri) {
    if (!uri) {
        throw new Error("MongoDB URI is missing");
    }

    await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5_000,
    })
}

export function isMongoConnected() {
    return mongoose.connection.readyState === 1
}

export async function disconnectMongo() {
    await mongoose.disconnect();
}