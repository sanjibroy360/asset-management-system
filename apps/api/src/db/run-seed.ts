import { loadEnv } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "./connection.js";
import { initDatabase } from "./init.js";
import { seedDatabase } from "./seed.js";

const config = loadEnv();

await connectDatabase(config.mongoUri);
await initDatabase();
await seedDatabase(new Date());
await disconnectDatabase();
