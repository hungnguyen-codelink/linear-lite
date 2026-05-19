import PgBoss from "pg-boss";
import { runNightlyDigest } from "./service";

const boss = new PgBoss(process.env.DATABASE_URL!);

export async function startDigestWorker() {
  await boss.start();

  // Schedule daily at midnight
  await boss.schedule("nightly-digest", "0 0 * * *", {}, {});

  await boss.work("nightly-digest", async () => {
    console.log("[Digest] Running nightly digest...");
    await runNightlyDigest();
    console.log("[Digest] Nightly digest complete");
  });

  console.log("[Digest] Worker started, digest scheduled for midnight daily");
}

// Run this directly with: pnpm tsx src/modules/digest/job.ts
const isMain = process.argv[1]?.endsWith("digest/job.ts");
if (isMain) {
  startDigestWorker().catch(console.error);
}