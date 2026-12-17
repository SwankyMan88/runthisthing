// Profiles, and who's signed in
import type { D1Database } from "@cloudflare/workers-types";
import { Router, type Request } from "express";
import { reportFrom } from "./comments.ts";
import { unread } from "./notifications.ts";
import { card, img, likeFrom } from "./programs.ts";

const reserved = /^(admin|administrator|mod|moderator|staff|support|system|official|rtt|runthisthing|lowarc)$/i;

export function people(db: D1Database, userId: (req: Request) => Promise<string | undefined>) {
  const router = Router();

  router.get("/me", async (req, res) => {
    const id = await userId(req);
    const person = id && await db.prepare(`SELECT name, (SELECT ${img} FROM programs p WHERE p.id = people.picture) AS img, EXISTS (SELECT 1 FROM moderators WHERE person = people.id) AS moderator FROM people WHERE id = ?`).bind(id).first();
    if (!person) return void res.json({ signedIn: !!id });
    const { results: programs } = await db.prepare(`SELECT p.id, p.name, ${img}, (SELECT name FROM people WHERE id = p.owner) AS by FROM programs p WHERE p.id IN (SELECT program FROM developers WHERE person = ?) ORDER BY p.updated DESC`).bind(id).all();
    res.json({ signedIn: true, ...person, programs, unread: await unread(db, id) });
  });

  router.put("/me", async (req, res) => {
    const id = await userId(req);
    if (!id) return void res.status(401).json({ error: "Sign in first." });
    const { name, bio = "", picture, banner } = req.body ?? {};
    if (typeof name !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_-]{1,29}$/.test(name)) return void res.status(400).json({ error: "Names are 2 to 30 letters, numbers, - and _." });
    if (typeof bio !== "string" || bio.length > 200) return void res.status(400).json({ error: "That bio is too long." });
    try {
      if (reserved.test(name)) throw new Error("UNIQUE");
      await db.prepare("INSERT INTO people (id, name, bio) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name, bio = excluded.bio").bind(id, name, bio.trim()).run();
    } catch (error) {
      if (!String(error).includes("UNIQUE")) throw error;
      return void res.status(409).json({ error: "That name is taken." });
    }
    for (const [column, program] of [["picture", picture], ["banner", banner]]) {
      if (typeof program !== "string") continue;
      await db.prepare(`UPDATE people SET ${column} = (SELECT p.id FROM programs p WHERE p.id = ?2 AND p.thumb IS NOT NULL
        AND (p.id = people.${column} OR EXISTS (SELECT 1 FROM developers WHERE program = p.id AND person = ?1))) WHERE id = ?1`).bind(id, program).run();
    }
    res.json({ name, bio: bio.trim() });
  });

  // you and them are how much the viewer and each person follow each other: 0, 1, or 2 for best friends
  // exact name first, then the shortest
  router.get("/people", async (req, res) => {
    const like = likeFrom(req.query.q);
    if (!like) return void res.json([]);
    const { results } = await db.prepare(`
      SELECT name, bio, (SELECT ${img} FROM programs p WHERE p.id = people.picture) AS img FROM people
      WHERE name LIKE ?1 ESCAPE '\\' ORDER BY name = ?2 DESC, length(name), name LIMIT 20`).bind(like, String(req.query.q).trim()).all();
    res.json(results);
  });

  router.get("/people/:name", async (req, res) => {
    const who = await db.prepare(`
      SELECT id, name, bio, joined,
        (SELECT ${img} FROM programs p WHERE p.id = people.picture) AS img,
        (SELECT ${img} FROM programs p WHERE p.id = people.banner) AS banner,
        (SELECT count(*) FROM posts WHERE author = people.id) AS posts,
        (SELECT count(*) FROM comments WHERE author = people.id AND deleted = 0) AS comments
      FROM people WHERE name = ?`).bind(req.params.name).first<{ id?: string }>();
    if (!who) return void res.status(404).json({ error: "Nobody has that name." });
    const { results: programs } = await db.prepare(`SELECT ${card} FROM programs p WHERE p.id IN (SELECT program FROM developers WHERE person = ?) ORDER BY p.updated DESC`).bind(who.id!).all();
    const viewer = await userId(req) ?? "";
    // TODO: page these once someone has thousands
    const { results: related } = await db.prepare(`
      SELECT o.name, o.bio, (SELECT ${img} FROM programs p WHERE p.id = o.picture) AS img,
        EXISTS (SELECT 1 FROM follows WHERE person = ?1 AND follows = o.id) AS followed,
        EXISTS (SELECT 1 FROM follows WHERE person = o.id AND follows = ?1) AS follower,
        coalesce((SELECT 1 + best FROM follows WHERE person = ?2 AND follows = o.id), 0) AS you,
        coalesce((SELECT 1 + best FROM follows WHERE person = o.id AND follows = ?2), 0) AS them
      FROM people o WHERE o.id IN (SELECT follows FROM follows WHERE person = ?1 UNION SELECT person FROM follows WHERE follows = ?1 UNION SELECT ?1)
      ORDER BY o.name LIMIT 3000`).bind(who.id!, viewer).all<{ name: string; bio: string; img: string; followed: number; follower: number; you: number; them: number }>();
    const [blocked, reported] = await Promise.all([
      db.prepare("SELECT 1 FROM blocks WHERE person = ? AND blocked = ?").bind(viewer, who.id!).first(),
      db.prepare("SELECT 1 FROM reports WHERE kind = 'person' AND target = ? AND person = ?").bind(who.id!, viewer).first(),
    ]);
    delete who.id;
    const names = (keep: (p: typeof related[0]) => unknown) => related.filter(keep).map(p => p.name);
    res.json({
      who, programs, blocked: !!blocked, reported: !!reported,
      people: related.map(({ name, bio, img }) => ({ name, bio, img })),
      lists: { following: names(p => p.followed), followers: names(p => p.follower), friends: names(p => p.followed && p.follower) },
      bonds: Object.fromEntries(related.filter(p => p.you || p.them).map(p => [p.name, { you: p.you, them: p.them }])),
    });
  });

  // 0 unfollows, 1 follows, 2 is best friends and needs them to follow you back.
  // Anything less than best ends it for them too
  router.put("/people/:name/follow", async (req, res) => {
    const me = await userId(req), level = req.body?.level;
    if (!me) return void res.status(401).json({ error: "Sign in to follow people." });
    if (![0, 1, 2].includes(level)) return void res.status(400).json({ error: "That request doesn't look right." });
    const them = await db.prepare("SELECT id FROM people WHERE name = ?").bind(req.params.name).first<{ id: string }>();
    if (!them) return void res.status(404).json({ error: "Nobody has that name." });
    if (them.id === me) return void res.status(400).json({ error: "You can't follow yourself." });
    const [done] = await db.batch([
      level ? db.prepare(`INSERT INTO follows (person, follows, best) SELECT ?1, ?2, ?3 WHERE EXISTS (SELECT 1 FROM people WHERE id = ?1)
          AND NOT EXISTS (SELECT 1 FROM blocks WHERE person IN (?1, ?2) AND blocked IN (?1, ?2))
          AND (?3 = 0 OR EXISTS (SELECT 1 FROM follows WHERE person = ?2 AND follows = ?1)) ON CONFLICT DO UPDATE SET best = excluded.best`).bind(me, them.id, level - 1)
        : db.prepare("DELETE FROM follows WHERE person = ? AND follows = ?").bind(me, them.id),
      db.prepare("UPDATE follows SET best = 0 WHERE person = ? AND follows = ? AND ? < 2").bind(them.id, me, level),
    ]);
    if (level && !done!.meta.changes) return void res.status(403).json({ error: level === 2 ? "You have to follow each other first." : "You can't follow them." });
    res.json({});
  });

  // goes by id, since names can change. TODO: somewhere for moderators to read these
  router.post("/people/:name/report", async (req, res) => {
    const said = reportFrom(req.body);
    if (!said) return void res.status(400).json({ error: "Pick what's wrong with it." });
    const { meta } = await db.prepare(`
      INSERT INTO reports (person, kind, target, reason, details) SELECT o.id, 'person', t.id, ?3, ?4
      FROM people t JOIN people o ON o.id = ?2 WHERE t.name = ?1 AND t.id <> ?2
      ON CONFLICT DO UPDATE SET reason = excluded.reason, details = excluded.details`).bind(req.params.name, await userId(req) ?? "", said.reason, said.details).run();
    if (!meta.changes) return void res.status(403).json({ error: "You can't report that. Sign in, or they might be gone." });
    res.json({});
  });

  // ends following both ways and any invites between you
  router.put("/people/:name/block", async (req, res) => {
    const me = await userId(req);
    if (!me) return void res.status(401).json({ error: "Sign in to block people." });
    const them = await db.prepare("SELECT id FROM people WHERE name = ?").bind(req.params.name).first<{ id: string }>();
    if (!them) return void res.status(404).json({ error: "Nobody has that name." });
    if (them.id === me) return void res.status(400).json({ error: "You can't block yourself." });
    const [done] = await db.batch([
      db.prepare("INSERT INTO blocks (person, blocked) SELECT ?1, ?2 WHERE EXISTS (SELECT 1 FROM people WHERE id = ?1) ON CONFLICT DO UPDATE SET blocked = excluded.blocked").bind(me, them.id),
      db.prepare("DELETE FROM follows WHERE person IN (?1, ?2) AND follows IN (?1, ?2) AND changes() = 1").bind(me, them.id),
      db.prepare("DELETE FROM invites WHERE person IN (?1, ?2) AND program IN (SELECT id FROM programs WHERE owner IN (?1, ?2) AND owner <> invites.person)").bind(me, them.id),
    ]);
    if (!done!.meta.changes) return void res.status(403).json({ error: "Pick a name for yourself first." });
    res.json({});
  });

  router.delete("/people/:name/block", async (req, res) => {
    await db.prepare("DELETE FROM blocks WHERE person = ? AND blocked = (SELECT id FROM people WHERE name = ?)").bind(await userId(req) ?? "", req.params.name).run();
    res.json({});
  });

  return router;
}
