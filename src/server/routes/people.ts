// Profiles, and who's signed in
import type { D1Database } from "@cloudflare/workers-types";
import { Router, type Request } from "express";
import { card, img } from "./programs.ts";

const reserved = /^(admin|administrator|mod|moderator|staff|support|system|official|rtt|runthisthing|lowarc)$/i;

export function people(db: D1Database, userId: (req: Request) => Promise<string | undefined>) {
  const router = Router();

  router.get("/me", async (req, res) => {
    const id = await userId(req);
    const person = id && await db.prepare(`SELECT name, (SELECT ${img} FROM programs p WHERE p.id = people.picture) AS img FROM people WHERE id = ?`).bind(id).first();
    if (!person) return void res.json({ signedIn: !!id });
    const { results: programs } = await db.prepare(`SELECT p.id, p.name, ${img}, (SELECT name FROM people WHERE id = p.owner) AS by FROM programs p WHERE p.id IN (SELECT program FROM developers WHERE person = ?) ORDER BY p.updated DESC`).bind(id).all();
    res.json({ signedIn: true, ...person, programs });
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

  // TODO: friends once following is saved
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
    delete who.id;
    res.json({ who, programs });
  });

  return router;
}
