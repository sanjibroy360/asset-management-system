import { loadEnv } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../db/connection.js";
import { initDatabase } from "../db/init.js";
import { assertLocalMongoUri } from "./assert-local-mongo.js";
import { seedTenThousandAssets } from "./seed-10k.js";

const perfUri =
  "mongodb://127.0.0.1:27017/asset_status_perf?directConnection=true";

assertLocalMongoUri(perfUri);
loadEnv();

await connectDatabase(perfUri);
await initDatabase();
const total = await seedTenThousandAssets(new Date());
console.log(`Seeded local performance database with ${total} assets`);
await disconnectDatabase();
