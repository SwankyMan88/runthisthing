// What the server does on a timer. The times are in wrangler.jsonc
import type { D1Database } from "@cloudflare/workers-types";
import { urgent } from "../reasons.ts";
import type { Email } from "./email.ts";

const day = 86400000;

/** Emails moderators about new urgent reports, at most once an hour so nobody can use it to fill their inboxes */
export async function alertModerators(db: D1Database, site: string, send: (to: string, email: Email) => Promise<void>, now = Date.now()) {
  const { results } = await db.prepare(`SELECT id FROM reports WHERE closed IS NULL AND alerted IS NULL AND reason IN (${urgent.map(() => "?")})
    AND NOT EXISTS (SELECT 1 FROM reports WHERE alerted > ?)`).bind(...urgent, now - 3600000).all<{ id: number }>();
  if (!results.length) return;
  const { results: moderators } = await db.prepare(`SELECT u.email FROM moderators m JOIN "user" u ON u.id = m.person`).all<{ email: string }>();
  const n = results.length;
  const sent = await Promise.allSettled(moderators.map(m => send(m.email, {
    subject: n === 1 ? "Urgent report" : `${n} urgent reports`, before: `Someone reported ${n === 1 ? "something" : "things"} on RunThisThing that can't wait.`,
    button: "Open Reports", url: `${site}/reports`, after: "You're getting this because you're a moderator.", // TODO: that page
  })));
  // if every one failed, the next run tries again
  if (sent.some(s => s.status === "fulfilled")) await db.prepare("UPDATE reports SET alerted = ? WHERE id IN (SELECT value FROM json_each(?))").bind(now, JSON.stringify(results.map(r => r.id))).run();
}

/** Deletes what the Privacy Policy says we don't keep. The law wants evidence kept for a year after it's sent to NCMEC */
export const cleanUp = (db: D1Database, now = Date.now()) => db.batch([
  db.prepare("DELETE FROM session WHERE expiresAt < ?").bind(new Date(now).toISOString()),
  db.prepare("DELETE FROM verification WHERE expiresAt < ?").bind(new Date(now).toISOString()),
  db.prepare(`DELETE FROM "rateLimit" WHERE lastRequest < ?`).bind(now - day),
  db.prepare("DELETE FROM evidence WHERE created < ?").bind(now - 396 * day),
  db.prepare("DELETE FROM suspensions WHERE until < ?").bind(now),
]);
