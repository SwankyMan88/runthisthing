// What moderators see: everything reported and not dealt with yet, grouped by what it is
import type { D1Database } from "@cloudflare/workers-types";
import { Router, type Request } from "express";

const kinds = new Set(["comment", "post", "program", "person", "site"]);

export function reports(db: D1Database, userId: (req: Request) => Promise<string | undefined>) {
  const router = Router();
  const moderator = async (req: Request) => {
    const me = await userId(req);
    return me && await db.prepare("SELECT 1 FROM moderators WHERE person = ?").bind(me).first() ? me : undefined;
  };

  // who reported stays private, even here. TODO: pages once there are more than 100 at a time
  router.get("/reports", async (req, res) => {
    if (!await moderator(req)) return void res.status(403).json({ error: "Only moderators can see this." });
    const name = (id: string) => `(SELECT name FROM people WHERE id = ${id})`;
    const { results } = await db.prepare(`
      SELECT r.kind, r.target, count(*) AS count, max(r.created) AS last, json_group_array(json_object('reason', r.reason, 'details', r.details)) AS said,
        coalesce(c.text, w.text, o.bio) AS text, coalesce(p.name, o.name) AS name,
        coalesce(${name("c.author")}, ${name("w.author")}, ${name("p.owner")}) AS by,
        c.program AS onProgram, c.post AS onPost, c.deleted, (r.kind <> 'site' AND c.id IS NULL AND w.id IS NULL AND p.id IS NULL AND o.id IS NULL) AS gone
      FROM reports r
        LEFT JOIN comments c ON r.kind = 'comment' AND c.id = CAST(r.target AS INTEGER)
        LEFT JOIN posts w ON r.kind = 'post' AND w.id = CAST(r.target AS INTEGER)
        LEFT JOIN programs p ON r.kind = 'program' AND p.id = r.target
        LEFT JOIN people o ON r.kind = 'person' AND o.id = r.target
      WHERE r.closed IS NULL GROUP BY r.kind, r.target ORDER BY count DESC, last DESC LIMIT 100`).all<{ said: string }>();
    res.json(results.map(r => ({ ...r, said: JSON.parse(r.said) })));
  });

  // a request to let programs load from a site. Allowing it means adding it to spy.ts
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

  // removing a profile only clears its picture, banner and bio. TODO: banning
  router.post("/reports/:kind/:target", async (req, res) => {
    const me = await moderator(req), { kind, target } = req.params, removed = req.body?.remove === true || req.body?.remove === "account";
    if (!me) return void res.status(403).json({ error: "Only moderators can do that." });
    if (!kinds.has(kind)) return void res.status(400).json({ error: "That request doesn't look right." });
    const parent = kind === "comment" && removed ? (await db.prepare("SELECT parent FROM comments WHERE id = ?").bind(target).first<{ parent: number | null }>())?.parent ?? 0 : 0;
    const remove = {
      comment: [
        db.prepare("UPDATE comments SET text = '', deleted = 1, pinned = 0 WHERE id = ?").bind(target),
        db.prepare("DELETE FROM comments WHERE id IN (?1, ?2) AND deleted = 1 AND NOT EXISTS (SELECT 1 FROM comments r WHERE r.parent = comments.id)").bind(target, parent),
        db.prepare("DELETE FROM comments WHERE id = ? AND deleted = 1 AND NOT EXISTS (SELECT 1 FROM comments r WHERE r.parent = comments.id)").bind(parent), // the gap above it
      ],
      site: [],
      post: [db.prepare("DELETE FROM posts WHERE id = ?").bind(target)],
      program: [db.prepare("DELETE FROM programs WHERE id = ?").bind(target)],
      person: req.body?.remove === "account"
        ? [db.prepare(`DELETE FROM "user" WHERE id = ? AND id NOT IN (SELECT person FROM moderators)`).bind(target)] // under 13, everything goes
        : [db.prepare("UPDATE people SET bio = '', picture = NULL, banner = NULL WHERE id = ?").bind(target)],
    }[kind]!;
    // tell whoever made it, with the reason most people gave. Runs first so it can still read the text
    const told = db.prepare(`INSERT INTO removals (person, kind, what, reason, created)
      SELECT x.person, ?1, x.what, (SELECT reason FROM reports WHERE kind = ?1 AND target = ?2 AND closed IS NULL GROUP BY reason ORDER BY count(*) DESC LIMIT 1), ?3
      FROM (
        SELECT author AS person, substr(text, 1, 140) AS what FROM comments WHERE ?1 = 'comment' AND id = CAST(?2 AS INTEGER) AND deleted = 0
        UNION ALL SELECT author, substr(text, 1, 140) FROM posts WHERE ?1 = 'post' AND id = CAST(?2 AS INTEGER)
        UNION ALL SELECT owner, name FROM programs WHERE ?1 = 'program' AND id = ?2
        UNION ALL SELECT id, NULL FROM people WHERE ?1 = 'person' AND id = ?2
      ) x WHERE EXISTS (SELECT 1 FROM reports WHERE kind = ?1 AND target = ?2 AND closed IS NULL)`).bind(kind, target, Date.now());
    const [, closed] = await db.batch([
      removed && req.body.remove !== "account" ? told : db.prepare("SELECT 1"),
      db.prepare("UPDATE reports SET closed = ?, closed_by = ?, outcome = ? WHERE kind = ? AND target = ? AND closed IS NULL").bind(Date.now(), me, removed ? "removed" : "kept", kind, target),
      ...removed ? remove : [],
    ]);
    if (!closed!.meta.changes) return void res.status(409).json({ error: "Someone already dealt with this." });
    res.json({});
  });

  return router;
}
