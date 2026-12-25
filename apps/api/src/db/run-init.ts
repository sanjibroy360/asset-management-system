import { loadEnv } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "./connection.js";
import { initDatabase } from "./init.js";

const config = loadEnv();

await connectDatabase(config.mongoUri);
await initDatabase();
await disconnectDatabase();
