import { NextResponse } from "next/server";
import { inngest } from "@/lib/inngest/client";

export async function POST() {
  try {
    // Trigger the poll function
    await inngest.send({
      name: "admin/poll",
      data: {},
    });

    return NextResponse.json({
      success: true,
      message: "Poll triggered. Check Inngest dev server for progress."
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
