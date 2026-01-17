
import { generateVideoAnalysis } from "../src/lib/ai/analysis";

const dummyTranscript = `
Welcome back to FPL Daily.
Let's talk about Manchester City. Pep Roulette is a massive risk this week. Foden might be rotated for the Champions League match, so be careful. 
I think Arsenal are the team to target. Their defense is looking solid and they have great fixtures. Buy Saka instantly. He is essential.
On the other hand, avoid Chelsea assets. Their attack is disjointed.
For strategy, I say save your transfer this week. Don't take a hit.
My captain pick is Haaland, obviously.
`;

async function test() {
    console.log("Testing Analysis...");
    try {
        const result = await generateVideoAnalysis(dummyTranscript);
        console.log("Analysis Result:");
        console.log(JSON.stringify(result, null, 2));

        // Simple assertions
        const hasRisk = result.riskFlags?.some(r => r.type === "rotation" && r.player.includes("Foden"));
        const hasTeamTarget = result.teamTargets?.some(t => t.team === "Arsenal" && t.sentiment === "target");
        const hasSignal = result.transfersIn?.some(t => t.signal === "buy");

        if (hasRisk && hasTeamTarget && hasSignal) {
            console.log("✅ SUCCESS: Extracted Risks, Team Targets, and Signals correctly.");
        } else {
            console.log("❌ FAILURE: Missing expected fields.");
        }

    } catch (e) {
        console.error(e);
    }
    process.exit(0);
}

test();
