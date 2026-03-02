// POST /api/digest — trigger weekly/monthly email digest
// Protected by a shared CRON_SECRET header (set in env).
// Called by Vercel Cron or external scheduler.
import { NextRequest, NextResponse } from "next/server";
import { db, workspaces, announcements, digestSettings } from "@/lib/db";
import { eq, and, gte } from "drizzle-orm";
import { escapeHtml } from "@/lib/escape-html";

export async function POST(req: NextRequest) {
  // Verify cron secret — prevent unauthorized digest triggers
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: "Email not configured" }, { status: 500 });
  }

  const now = new Date();
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  // Get all digest settings
  const digests = await db
    .select()
    .from(digestSettings)
    .where(eq(digestSettings.enabled, true));

  let sent = 0;

  for (const digest of digests) {
    // Check if it's time to send
    const lookback = digest.frequency === "monthly" ? oneMonthAgo : oneWeekAgo;

    if (digest.lastSentAt && digest.lastSentAt > lookback) {
      continue; // Not time yet
    }

    // Fetch workspace
    const [ws] = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.id, digest.workspaceId))
      .limit(1);

    if (!ws) continue;

    // Fetch announcements stats
    const anns = await db
      .select()
      .from(announcements)
      .where(eq(announcements.workspaceId, ws.id));

    // Build email body — XSS-safe: all dynamic content is escaped
    const rows = anns
      .map((ann) => {
        const title = escapeHtml(ann.title);
        const status = escapeHtml(ann.status);
        return `
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #333;">${title}</td>
            <td style="padding: 8px; border-bottom: 1px solid #333;">${status}</td>
            <td style="padding: 8px; border-bottom: 1px solid #333;">${ann.impressionCount.toLocaleString()}</td>
            <td style="padding: 8px; border-bottom: 1px solid #333;">${ann.clickCount.toLocaleString()}</td>
          </tr>`;
      })
      .join("");

    const wsName = escapeHtml(ws.name);
    const period = digest.frequency === "monthly" ? "Monthly" : "Weekly";

    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>AnnouncKit Digest</title></head>
<body style="font-family: sans-serif; background: #0f0f0f; color: #e5e5e5; padding: 32px;">
  <h1 style="color: #f59e0b;">📢 AnnouncKit — ${period} Digest</h1>
  <p>Here's your ${period.toLowerCase()} summary for <strong>${wsName}</strong>.</p>
  <table style="width: 100%; border-collapse: collapse; margin-top: 16px;">
    <thead>
      <tr style="background: #1a1a1a;">
        <th style="padding: 8px; text-align: left;">Announcement</th>
        <th style="padding: 8px; text-align: left;">Status</th>
        <th style="padding: 8px; text-align: left;">Impressions</th>
        <th style="padding: 8px; text-align: left;">Clicks</th>
      </tr>
    </thead>
    <tbody>${rows || '<tr><td colspan="4" style="padding: 8px;">No announcements yet.</td></tr>'}</tbody>
  </table>
  <p style="margin-top: 32px; color: #666; font-size: 12px;">
    AnnouncKit — <a href="https://announckit.threestack.io" style="color: #f59e0b;">announckit.threestack.io</a>
  </p>
</body>
</html>`;

    // Send via Resend
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL ?? "hello@announckit.threestack.io",
        to: digest.recipientEmail,
        subject: `AnnouncKit ${period} Digest — ${ws.name}`,
        html,
      }),
    });

    if (res.ok) {
      await db
        .update(digestSettings)
        .set({ lastSentAt: now })
        .where(eq(digestSettings.id, digest.id));
      sent++;
    } else {
      console.error(`Failed to send digest to ${digest.recipientEmail}:`, await res.text());
    }
  }

  return NextResponse.json({ sent });
}
