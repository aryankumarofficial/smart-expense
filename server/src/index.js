import "dotenv/config";
import {once} from "node:events";
import express from "express";
import {
    connectMongo, disconnectMongo, isMongoConnected
} from "./db/mongo.js";
import {errorMiddleware} from "./midlleware/error.middleware.js";
import groupsRouter from "./routes/groups.js"

import authRouter from "./routes/auth.js"
const app = express();
app.disable("x-powered-by");
app.use(express.json({limit: "100kb"}))

let shuttingDown = false;

app.get("/health", (_req, res) => {
    const ready = !shuttingDown && isMongoConnected();
    res.status(ready ? 200 : 503).json({
        status: ready ? "OK" : "Unavailable",
    })
})

app.use("/api/auth",authRouter)
app.use("/api/groups", groupsRouter)

app.use(errorMiddleware);

async function main() {
    const port = Number(process.env.PORT) ?? 3000;
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("Invalid Port")
    }

    await connectMongo(process.env.MONGODB_URI);
    const host = process.env.HOST ?? "127.0.0.1";
    const server = app.listen(port, host);
    await once(server, "listening");
    console.log(`SmartExpanse API listening at http://${host}:${port}`);

    const shutdown = (signal) => {
        if (shuttingDown) return;
        shuttingDown = true;
        console.log(`${signal}: Shutting Down`);

        const deadline = setTimeout(() => process.exit(1), 10_000);
        deadline.unref();

        server.close(async (err) => {
            try {
                await disconnectMongo();
                if (err) process.exitCode = 1;
            } catch {
                console.error("MongoDB shutdown failed");
                process.exitCode = 1;
            } finally {
                clearTimeout(deadline);
            }
        });
    };

    process.once("SIGINT", () => shutdown('SIGINT'))
    process.on("SIGTERM", () => shutdown('SIGTERM'));
}

main().catch(async (err) => {
    console.error(`API startup Failed (${err.code ?? err.name}). Check PORT and MongoDB settings`);
    process.exitCode = 1;
    await disconnectMongo().catch(() => {
    });
})