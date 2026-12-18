// What moderators see: everything reported and not dealt with yet, grouped by what it is. And suspending people
import type { D1Database, D1PreparedStatement } from "@cloudflare/workers-types";
import { Router, type Request, type RequestHandler } from "express";
import { urgent } from "../../reasons.ts";
import { keepCopy, things } from "../things.ts";

const day = 86400000;

/** Suspended people can read, report, block, and delete their own things. Nothing else */
export const suspended = (db: D1Database, userId: (req: Request) => Promise<string | undefined>): RequestHandler => async (req, res, next) => {
  if (["GET", "HEAD", "DELETE"].includes(req.method) || /\/(report|block|seen)\/?$/.test(req.path)) return next();
  const found = await db.prepare("SELECT until FROM suspensions WHERE person = ? AND (until IS NULL OR until > ?)").bind(await userId(req) ?? "", Date.now()).first<{ until: number | null }>();
  if (!found) return next();
  res.status(403).json({ error: `Your account is suspended${found.until ? " until " + new Date(found.until).toLocaleDateString("en-US", { dateStyle: "long" }) : ""}.` });
};

export const moderatorFrom = (db: D1Database, userId: (req: Request) => Promise<string | undefined>) => async (req: Request) => {
  const me = await userId(req);
  return me && await db.prepare("SELECT 1 FROM moderators WHERE person = ?").bind(me).first() ? me : undefined;
};

export function reports(db: D1Database, userId: (req: Request) => Promise<string | undefined>) {
  const router = Router(), moderator = moderatorFrom(db, userId);

  // who reported stays private, even here. TODO: pages once there are more than 100 at a time
  router.get("/reports", async (req, res) => {
    if (!await moderator(req)) return void res.status(403).json({ error: "Only moderators can see this." });
    const name = (id: string) => `(SELECT name FROM people WHERE id = ${id})`;
    const { results } = await db.prepare(`
      SELECT r.kind, r.target, count(*) AS count, max(r.created) AS last, json_group_array(json_object('reason', r.reason, 'details', r.details)) AS said,
        coalesce(c.text, w.text, iif(o.nick = '', o.bio, trim(o.nick || char(10) || o.bio, char(10))), t.bio, s.note) AS text, coalesce(p.name, o.name, t.name) AS name,
        coalesce(${name("c.author")}, ${name("w.author")}, ${name("p.owner")}, ${name("s.person")}, ${name("(SELECT person FROM team_members WHERE team = t.id AND role = 'leader')")},
          ${name("(SELECT person FROM evidence WHERE kind = r.kind AND target = r.target ORDER BY id DESC LIMIT 1)")}) AS by,
        EXISTS (SELECT 1 FROM evidence WHERE kind = r.kind AND target = r.target) AS saved, (SELECT count(*) FROM notes WHERE kind = r.kind AND target = r.target) AS notes, s.program AS suggestedTo,
        c.program AS onProgram, c.post AS onPost, c.deleted, (r.kind <> 'site' AND c.id IS NULL AND w.id IS NULL AND p.id IS NULL AND o.id IS NULL AND t.id IS NULL AND s.id IS NULL) AS gone
      FROM reports r
        LEFT JOIN comments c ON r.kind = 'comment' AND c.id = CAST(r.target AS INTEGER)
        LEFT JOIN posts w ON r.kind = 'post' AND w.id = CAST(r.target AS INTEGER)
        LEFT JOIN programs p ON r.kind = 'program' AND p.id = r.target
        LEFT JOIN people o ON r.kind = 'person' AND o.id = r.target
        LEFT JOIN teams t ON r.kind = 'team' AND t.id = CAST(r.target AS INTEGER)
        LEFT JOIN suggestions s ON r.kind = 'suggestion' AND s.id = CAST(r.target AS INTEGER)
      WHERE r.closed IS NULL GROUP BY r.kind, r.target ORDER BY max(r.reason IN (${urgent.map(() => "?")})) DESC, count DESC, last DESC LIMIT 100`).bind(...urgent).all<{ said: string }>();
    res.json(results.map(r => ({ ...r, said: JSON.parse(r.said) })));
  });

  // a request to let programs load from a site. Allowing it means adding it to sandbox/_headers
  router.post("/sites", async (req, res) => {
    const me = await userId(req), url = URL.parse(String(req.body?.url ?? ""));
    if (!me) return void res.status(401).json({ error: "Sign in to request it" });
    if (!url || !/^(https?|wss?):$/.test(url.protocol) || !/^[a-z0-9.-]+\.[a-z][a-z0-9-]+$/.test(url.hostname) || url.hostname.length > 253) return void res.status(400).json({ error: "Can't request that" });
    const { meta } = await db.prepare(`INSERT INTO reports (person, kind, target, reason, details) SELECT id, 'site', ?2, 'Request', ?3 FROM people
      WHERE id = ?1 AND (SELECT count(*) FROM reports WHERE person = ?1 AND kind = 'site' AND closed IS NULL) < 20
      ON CONFLICT DO UPDATE SET details = excluded.details`).bind(me, url.hostname, (url.origin + url.pathname).slice(0, 500)).run();
    if (!meta.changes) return void res.status(429).json({ error: "Too many requests" });
    res.json({});
  });

  // remove: true removes it, "account" deletes the whole account, "name" gives them a random username. A profile only gets cleared.
  // suspend: how many days, 0 is until someone lifts it. copy: save a locked copy first
  router.post("/reports/:kind/:target", async (req, res) => {
    const me = await moderator(req), { kind, target } = req.params, { remove = false, suspend, copy } = req.body ?? {}, thing = things[kind], now = Date.now();
    if (!me) return void res.status(403).json({ error: "Only moderators can do that." });
    if ((!thing && kind !== "site") || ![false, true, ...kind === "person" ? ["account", "name"] : []].includes(remove) || ![undefined, 0, 1, 7, 30].includes(suspend)) return void res.status(400).json({ error: "That request doesn't look right." });
    // the reason most people gave
    const open = await db.prepare("SELECT reason FROM reports WHERE kind = ? AND target = ? AND closed IS NULL GROUP BY reason ORDER BY count(*) DESC LIMIT 1").bind(kind, target).first<{ reason: string }>();
    if (!open) return void res.status(409).json({ error: "Someone already dealt with this." });

    const found = thing && await db.prepare(`SELECT ${thing.who} AS who, ${remove === "name" ? "x.name" : thing.what} AS what FROM ${thing.table} x WHERE ${thing.where}`).bind(target).first<{ who: string | null; what: string | null }>();
    // if they already deleted it, the copy still knows who it was
    const who = found?.who ?? (thing && (await db.prepare("SELECT person FROM evidence WHERE kind = ? AND target = ? ORDER BY id DESC LIMIT 1").bind(kind, target).first<{ person: string | null }>())?.person);
    if (copy === true && found) await keepCopy(db, kind, target);

    const tell = (what: string, text: string | null) => db.prepare("INSERT INTO removals (person, kind, what, reason, created) SELECT id, ?, ?, ?, ? FROM people WHERE id = ?").bind(what, text, open.reason, now, who ?? "");
    const parent = kind === "comment" && remove ? (await db.prepare("SELECT parent FROM comments WHERE id = ?").bind(target).first<{ parent: number | null }>())?.parent ?? 0 : 0;
    const gone: Record<string, D1PreparedStatement[]> = {
      comment: [
        db.prepare("UPDATE comments SET text = '', deleted = 1, pinned = 0 WHERE id = ?").bind(target),
        db.prepare("DELETE FROM comments WHERE id IN (?1, ?2) AND deleted = 1 AND NOT EXISTS (SELECT 1 FROM comments r WHERE r.parent = comments.id)").bind(target, parent),
        db.prepare("DELETE FROM comments WHERE id = ? AND deleted = 1 AND NOT EXISTS (SELECT 1 FROM comments r WHERE r.parent = comments.id)").bind(parent), // the gap above it
      ],
      person: [remove === "account" ? db.prepare(`DELETE FROM "user" WHERE id = ? AND id NOT IN (SELECT person FROM moderators)`).bind(target) // under 13, everything goes
        : remove === "name" ? db.prepare("UPDATE people SET name = 'user-' || lower(hex(randomblob(4))), nick = '' WHERE id = ?").bind(target)
        : db.prepare("UPDATE people SET nick = '', bio = '', picture = NULL, banner = NULL WHERE id = ?").bind(target)],
    };
    const until = suspend ? now + suspend * day : null;
    const lock = suspend !== undefined && who && !await db.prepare("SELECT 1 FROM moderators WHERE person = ?").bind(who).first();
    await db.batch([
      ...remove && remove !== "account" && found ? [tell(remove === "name" ? "name" : kind, found.what)] : [],
      ...remove === "name" ? [db.prepare("DELETE FROM verification WHERE identifier = 'username:' || ?").bind(target)] : [], // or an old link could bring one back
      ...lock ? [
        db.prepare("INSERT INTO suspensions (person, until, by, created) SELECT id, ?, ?, ? FROM people WHERE id = ? ON CONFLICT DO UPDATE SET until = excluded.until, by = excluded.by, created = excluded.created").bind(until, me, now, who),
        tell("suspended", until ? String(until) : null),
      ] : [],
      // nothing wrong with it, so there's no reason to hold on to a copy
      ...!remove && !lock && found ? [db.prepare("DELETE FROM evidence WHERE kind = ?1 AND target = ?2 AND created >= (SELECT min(created) FROM reports WHERE kind = ?1 AND target = ?2 AND closed IS NULL)").bind(kind, target)] : [],
      db.prepare("UPDATE reports SET closed = ?, closed_by = ?, outcome = ? WHERE kind = ? AND target = ? AND closed IS NULL").bind(now, me, remove ? "removed" : "kept", kind, target),
      ...remove && thing ? gone[kind] ?? [db.prepare(`DELETE FROM ${thing.table} WHERE id = ?`).bind(target)] : [],
    ]);
    res.json({});
  });

  router.get("/suspensions", async (req, res) => {
    if (!await moderator(req)) return void res.status(403).json({ error: "Only moderators can see this." });
    const { results } = await db.prepare("SELECT o.name, s.until, (SELECT name FROM people WHERE id = s.by) AS by FROM suspensions s JOIN people o ON o.id = s.person WHERE s.until IS NULL OR s.until > ? ORDER BY s.created DESC").bind(Date.now()).all();
    res.json(results);
  });

  router.delete("/suspensions/:name", async (req, res) => {
    if (!await moderator(req)) return void res.status(403).json({ error: "Only moderators can do that." });
    await db.prepare("DELETE FROM suspensions WHERE person = (SELECT id FROM people WHERE name = ?)").bind(req.params.name).run();
    res.json({});
  });

  return router;
}
