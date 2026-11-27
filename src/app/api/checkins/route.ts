import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { utcDateKey } from "@/lib/dates";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function rateLimitHash(request: NextRequest) {
  const secret = process.env.RATE_LIMIT_SECRET;
  if (!secret) throw new Error("RATE_LIMIT_SECRET is required.");
  const forwardedFor = request.headers.get("x-forwarded-for");
  const address = forwardedFor?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  return createHmac("sha256", secret).update(address).digest("hex");
}

async function sendOwnerNotification(memberId: string, problemName: string, submittedAt: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFICATION_EMAIL;
  if (!apiKey || !to) throw new Error("RESEND_API_KEY and NOTIFICATION_EMAIL are required.");

  const resend = new Resend(apiKey);
  const sent = await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || "Intake 47 <onboarding@resend.dev>",
    to,
    subject: "[INTAKE 47] Someone solved a problem! 🚀",
    text: [
      "Another member showed up today!",
      "",
      `Member: ${memberId}`,
      `Problem: ${problemName}`,
      `Date and time: ${new Date(submittedAt).toISOString()}`,
      "",
      "A little consistency goes a long way. ❤️",
    ].join("\n"),
  });
  if (sent.error) throw new Error(sent.error.message);
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > 4096) {
    return errorResponse("The check-in request is too large.", 413);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse("Please send valid JSON.", 400);
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("memberId" in payload) ||
    !("problemName" in payload)
  ) {
    return errorResponse("A member ID and problem name are required.", 400);
  }

  const { memberId, problemName } = payload as { memberId: unknown; problemName: unknown };
  if (typeof memberId !== "string" || !uuidPattern.test(memberId)) {
    return errorResponse("Your browser member ID is invalid. Refresh and try again.", 400);
  }
  if (typeof problemName !== "string" || !problemName.trim() || problemName.trim().length > 120) {
    return errorResponse("Enter a problem name between 1 and 120 characters.", 400);
  }

  try {
    const supabase = getSupabase();
    const { data: allowed, error: rateLimitError } = await supabase.rpc("consume_rate_limit", {
      p_identifier_hash: rateLimitHash(request),
      p_limit: 10,
      p_window_seconds: 60,
    });
    if (rateLimitError) {
      console.error("Could not check the submission rate limit.", rateLimitError);
      return errorResponse("Check-ins are temporarily unavailable. Please try again shortly.", 503);
    }
    if (allowed !== true) {
      return errorResponse("Too many attempts. Please wait a minute and try again.", 429);
    }

    const submittedAt = new Date().toISOString();
    const submissionDate = utcDateKey(new Date(submittedAt));
    const { data: inserted, error: insertError } = await supabase
      .from("daily_submissions")
      .insert({
        member_id: memberId,
        problem_name: problemName.trim(),
        submission_date: submissionDate,
        submitted_at: submittedAt,
      })
      .select("problem_name, submitted_at")
      .single();

    if (insertError?.code === "23505") {
      const { data: existing, error: existingError } = await supabase
        .from("daily_submissions")
        .select("problem_name")
        .eq("member_id", memberId)
        .eq("submission_date", submissionDate)
        .maybeSingle();
      if (existingError) {
        console.error("Could not retrieve existing daily check-in.", existingError);
        return errorResponse("Your check-in already exists, but we couldn’t load it.", 503);
      }
      return NextResponse.json(
        { alreadySubmitted: true, problemName: existing?.problem_name ?? "" },
        { status: 409 },
      );
    }
    if (insertError || !inserted) {
      console.error("Could not save daily check-in.", insertError);
      return errorResponse("Your check-in couldn’t be saved. Please try again.", 503);
    }

    let notificationSent = true;
    try {
      await sendOwnerNotification(memberId, inserted.problem_name, inserted.submitted_at);
    } catch (notificationError) {
      notificationSent = false;
      console.error("Check-in saved, but the owner notification failed.", notificationError);
    }

    return NextResponse.json({
      alreadySubmitted: false,
      notificationSent,
      problemName: inserted.problem_name,
      submittedAt: inserted.submitted_at,
    }, { status: 201 });
  } catch (error) {
    console.error("Daily check-in API failed.", error);
    return errorResponse("Check-ins are temporarily unavailable. Please try again shortly.", 503);
  }
}
