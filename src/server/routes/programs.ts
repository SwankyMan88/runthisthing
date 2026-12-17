// Making, opening, saving and forking programs
import { randomBytes } from "node:crypto";
import type { D1Database } from "@cloudflare/workers-types";
import { json, Router, type Request } from "express";
import { filesError } from "../../client/editor/files.ts";

const biggest = 1_000_000;

// the files go in as one piece of JSON, so it's one query no matter how many there are
const addFiles = "INSERT INTO files (program, path, text) SELECT ?1, key, value FROM json_each(?2)";

export function programs(db: D1Database, userId: (req: Request) => Promise<string | undefined>) {
  const router = Router();
  router.use(json({ limit: "2mb" }));

  const nameFrom = (body: any) => {
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    return name.length <= 100 ? name : "";
  };
  const named = (person: string) => db.prepare("SELECT 1 FROM people WHERE id = ?").bind(person).first();

  const read = (body: any): { files?: string; error?: string } => {
    const files = body?.files;
    if (!files || typeof files !== "object" || Array.isArray(files)) return { error: "There aren't any files." };
    const error = filesError(Object.entries(files));
    if (error) return { error };
    const text = JSON.stringify(files);
    return Buffer.byteLength(text) > biggest ? { error: "That's too big. All the files together can be about 1 MB." } : { files: text };
  };

  router.post("/", async (req, res) => {
    const person = await userId(req);
    if (!person) return void res.status(401).json({ error: "Sign in to save." });
    if (!await named(person)) return void res.status(403).json({ error: "Pick a name for yourself first." });
    const name = nameFrom(req.body);
    if (!name) return void res.status(400).json({ error: "Names are 1 to 100 letters." });
    const { files, error } = read(req.body);
    if (error) return void res.status(400).json({ error });

    const id = randomBytes(6).toString("hex"), now = Date.now();
    await db.batch([
      db.prepare("INSERT INTO programs (id, owner, name, created, updated) VALUES (?1, ?2, ?3, ?4, ?4)").bind(id, person, name, now),
      db.prepare(addFiles).bind(id, files!),
    ]);
    res.status(201).json({ id, updated: now });
  });

  router.get("/:id", async (req, res) => {
    const { id } = req.params;
    const program = await db.prepare(`
      SELECT p.id, p.name, p.created, p.updated, p.owner, p.is_fork AS isFork, o.name AS by,
        (SELECT count(*) FROM programs WHERE forked_from = p.id) AS forks, f.id AS fromId, f.name AS fromName, fo.name AS fromBy
      FROM programs p JOIN people o ON o.id = p.owner LEFT JOIN programs f ON f.id = p.forked_from LEFT JOIN people fo ON fo.id = f.owner
      WHERE p.id = ?`).bind(id).first<{ owner?: string }>();
    if (!program) return void res.status(404).json({ error: "There's no program here. It might have been deleted." });
    const person = await userId(req);
    const [files, developer] = await Promise.all([
      db.prepare("SELECT path, text FROM files WHERE program = ?").bind(id).all<{ path: string; text: string }>(),
      person && db.prepare("SELECT 1 FROM developers WHERE program = ? AND person = ?").bind(id, person).first(),
    ]);
    const isOwner = program.owner === person;
    delete program.owner;
    res.json({ ...program, isOwner, canSave: !!developer, files: Object.fromEntries(files.results.map(f => [f.path, f.text])) });
  });

  router.get("/:id/forks", async (req, res) => {
    const { results } = await db.prepare(`
      SELECT p.id, p.name, p.updated, o.name AS by,
        (SELECT count(*) FROM likes WHERE program = p.id) AS likes,
        (SELECT count(*) FROM programs WHERE forked_from = p.id) AS forks,
        (SELECT count(*) FROM developers WHERE program = p.id) AS developers
      FROM programs p JOIN people o ON o.id = p.owner WHERE p.forked_from = ? ORDER BY p.updated DESC LIMIT 500`).bind(req.params.id).all();
    res.json(results);
  });

  // files are only sent if you changed something before forking
  router.post("/:id/fork", async (req, res) => {
    const from = req.params.id;
    const person = await userId(req);
    if (!person) return void res.status(401).json({ error: "Sign in to fork." });
    if (!await named(person)) return void res.status(403).json({ error: "Pick a name for yourself first." });
    const { files, error } = req.body?.files ? read(req.body) : {};
    if (error) return void res.status(400).json({ error });

    const id = randomBytes(6).toString("hex"), now = Date.now();
    const copy = "INSERT INTO programs (id, owner, name, forked_from, is_fork, created, updated) SELECT ?1, ?2, name, id, 1, ?3, ?3 FROM programs WHERE id = ?4";
    const exists = "EXISTS (SELECT 1 FROM programs WHERE id = ?1)";
    const [made] = await db.batch([
      db.prepare(copy).bind(id, person, now, from),
      files ? db.prepare(`${addFiles} WHERE ${exists}`).bind(id, files)
        : db.prepare(`INSERT INTO files (program, path, text) SELECT ?1, path, text FROM files WHERE program = ?2 AND ${exists}`).bind(id, from),
    ]);
    if (!made!.meta.changes) return void res.status(404).json({ error: "There's no program here. It might have been deleted." });
    res.status(201).json({ id, updated: now });
  });

  router.patch("/:id", async (req, res) => {
    const name = nameFrom(req.body);
    if (!name) return void res.status(400).json({ error: "Names are 1 to 100 letters." });
    const { meta } = await db.prepare("UPDATE programs SET name = ? WHERE id = ? AND owner = ?").bind(name, req.params.id, await userId(req) ?? "").run();
    if (!meta.changes) return void res.status(403).json({ error: "Only the owner can rename this." });
    res.json({ name });
  });

  router.delete("/:id", async (req, res) => {
    const { meta } = await db.prepare("DELETE FROM programs WHERE id = ? AND owner = ?").bind(req.params.id, await userId(req) ?? "").run();
    if (!meta.changes) return void res.status(403).json({ error: "Only the owner can delete this." });
    res.json({});
  });

  // base is the save you started from. If it's not the newest one, another developer or another tab saved since
  router.put("/:id/files", async (req, res) => {
    const { id } = req.params, base = req.body?.base;
    const person = await userId(req);
    if (!person) return void res.status(401).json({ error: "Sign in to save." });
    const newest = () => db.prepare("SELECT p.updated FROM programs p JOIN developers d ON d.program = p.id WHERE p.id = ? AND d.person = ?").bind(id, person).first<{ updated: number }>();
    const clash = (updated: number) => void res.status(409).json({ error: "This was saved somewhere else since you opened it.", updated });

    const program = await newest();
    if (!program) return void res.status(403).json({ error: "You can't save to this program." });
    if (program.updated !== base) return clash(program.updated);
    const { files, error } = read(req.body);
    if (error) return void res.status(400).json({ error });

    // checked again in here, in case two people save at once
    const now = Math.max(Date.now(), base + 1);
    const unchanged = "EXISTS (SELECT 1 FROM programs WHERE id = ?1 AND updated = ?2)";
    const done = await db.batch([
      db.prepare(`DELETE FROM files WHERE program = ?1 AND ${unchanged}`).bind(id, base),
      db.prepare(`${addFiles.replace("?2", "?3")} WHERE ${unchanged}`).bind(id, base, files!),
      db.prepare(`UPDATE developers SET updated = ?3 WHERE program = ?1 AND person = ?4 AND ${unchanged}`).bind(id, base, now, person),
      db.prepare("UPDATE programs SET updated = ?3 WHERE id = ?1 AND updated = ?2").bind(id, base, now),
    ]);
    if (!done.at(-1)!.meta.changes) return clash((await newest())?.updated ?? 0);
    res.json({ updated: now });
  });

  return router;
}
