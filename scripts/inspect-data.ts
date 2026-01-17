
import { db } from "../src/lib/db";
import { extractedAdvice } from "../src/lib/db/schema";
import { desc } from "drizzle-orm";

async function inspectData() {
    const data = await db.select().from(extractedAdvice).orderBy(desc(extractedAdvice.createdAt)).limit(5);
    console.log(JSON.stringify(data, null, 2));
    process.exit(0);
}

inspectData();
