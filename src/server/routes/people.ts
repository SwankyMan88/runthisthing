// Profiles, and who's signed in
import type { D1Database } from "@cloudflare/workers-types";
import { Router, type Request } from "express";

const reserved = /^(admin|administrator|mod|moderator|staff|support|system|official|rtt|runthisthing|lowarc)$/i;

export function people(db: D1Database, userId: (req: Request) => Promise<string | undefined>) {
  const router = Router();

  router.get("/me", async (req, res) => {
    const id = await userId(req);
    // no name means they still have to pick one
    const person = id && await db.prepare("SELECT name FROM people WHERE id = ?").bind(id).first<{ name: string }>();
    res.json({ signedIn: !!id, name: person ? person.name : undefined });
  });

  router.put("/me", async (req, res) => {
    const id = await userId(req);
    if (!id) return void res.status(401).json({ error: "Sign in first." });
    const { name, bio = "" } = req.body ?? {};
    if (typeof name !== "string" || !/^[A-Za-z0-9][A-Za-z0-9_-]{1,29}$/.test(name)) return void res.status(400).json({ error: "Names are 2 to 30 letters, numbers, - and _." });
    if (typeof bio !== "string" || bio.length > 200) return void res.status(400).json({ error: "That bio is too long." });
    try {
      if (reserved.test(name)) throw new Error("UNIQUE");
      await db.prepare("INSERT INTO people (id, name, bio) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name, bio = excluded.bio").bind(id, name, bio.trim()).run();
    } catch (error) {
      if (!String(error).includes("UNIQUE")) throw error;
      return void res.status(409).json({ error: "That name is taken." });
    }
    res.json({ name, bio: bio.trim() });
  });

  // TODO: pictures once programs have thumbnails, and friends once following is saved
  router.get("/people/:name", async (req, res) => {
    const who = await db.prepare(`
      SELECT id, name, bio, joined,
        (SELECT count(*) FROM posts WHERE author = people.id) AS posts,
        (SELECT count(*) FROM comments WHERE author = people.id AND deleted = 0) AS comments
      FROM people WHERE name = ?`).bind(req.params.name).first<{ id?: string }>();
    if (!who) return void res.status(404).json({ error: "Nobody has that name." });
    const { results: programs } = await db.prepare(`
      SELECT id, name, updated, (SELECT name FROM people WHERE id = p.owner) AS by,
        (SELECT count(*) FROM likes WHERE program = p.id) AS likes,
        (SELECT count(*) FROM programs WHERE forked_from = p.id) AS forks,
        (SELECT count(*) FROM developers WHERE program = p.id) AS developers
      FROM programs p WHERE id IN (SELECT program FROM developers WHERE person = ?) ORDER BY updated DESC`).bind(who.id!).all();
    delete who.id;
    res.json({ who, programs });
  });

  return router;
}
