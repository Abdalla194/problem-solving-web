import { NextResponse } from "next/server";
import { utcDateKey } from "@/lib/dates";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function currentStreak(activeDays: string[], today: string) {
  const active = new Set(activeDays);
  const yesterday = new Date(`${today}T12:00:00.000Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  let cursor = active.has(today) ? today : utcDateKey(yesterday);
  if (!active.has(cursor)) return 0;

  let streak = 0;
  while (active.has(cursor)) {
    streak += 1;
    const previous = new Date(`${cursor}T12:00:00.000Z`);
    previous.setUTCDate(previous.getUTCDate() - 1);
    cursor = utcDateKey(previous);
  }
  return streak;
}

export async function GET() {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase.rpc("get_community_stats");
    if (error || !data) {
      console.error("Community stats query failed.", error);
      return NextResponse.json({ error: "Community stats are temporarily unavailable." }, { status: 503 });
    }

    return NextResponse.json({
      ...data,
      streak: currentStreak(data.activeDays, data.today),
    });
  } catch (error) {
    console.error("Community stats API failed.", error);
    return NextResponse.json({ error: "Community stats are temporarily unavailable." }, { status: 503 });
  }
}
