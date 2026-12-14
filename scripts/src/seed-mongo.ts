// Seeds MongoDB with the app's current product/hub/challenge data
// (hand-authored + the real ingested photos in ingested-products.ts).
// Replaces each collection's contents wholesale. With --if-empty, it only fills
// collections that have nothing in them, so it never touches existing data.
//
// Usage: MONGODB_URI=<connection string> pnpm --filter @workspace/scripts run seed-mongo [--if-empty]

import { connectDB, ProductModel, HubModel, ChallengeModel } from "@workspace/db";
import { MOCK_PRODUCTS, MOCK_HUBS, MOCK_CHALLENGES } from "../../artifacts/fitcheck/src/data/mock-data";

const onlyIfEmpty = process.argv.includes("--if-empty");

interface Collection {
  countDocuments(): PromiseLike<number>;
  deleteMany(filter: object): PromiseLike<unknown>;
  insertMany(docs: object[]): PromiseLike<unknown>;
}

async function seed(name: string, collection: Collection, docs: object[]) {
  if (onlyIfEmpty && (await collection.countDocuments()) > 0) {
    console.log(`kept existing ${name}`);
    return;
  }
  await collection.deleteMany({});
  await collection.insertMany(docs);
  console.log(`seeded ${docs.length} ${name}`);
}

async function main() {
  await connectDB();
  await seed("products", ProductModel, MOCK_PRODUCTS);
  await seed("hubs", HubModel, MOCK_HUBS);
  await seed("challenges", ChallengeModel, MOCK_CHALLENGES);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
