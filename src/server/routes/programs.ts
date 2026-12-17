// Making, opening and saving programs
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
    if (!await db.prepare("SELECT 1 FROM people WHERE id = ?").bind(person).first()) return void res.status(403).json({ error: "Pick a name for yourself first." });
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    if (!name || name.length > 100) return void res.status(400).json({ error: "Names are 1 to 100 letters." });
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
    const program = await db.prepare("SELECT p.id, p.name, p.created, p.updated, o.name AS by FROM programs p JOIN people o ON o.id = p.owner WHERE p.id = ?").bind(id).first();
    if (!program) return void res.status(404).json({ error: "There's no program here. It might have been deleted." });
    const person = await userId(req);
    const [files, developer] = await Promise.all([
      db.prepare("SELECT path, text FROM files WHERE program = ?").bind(id).all<{ path: string; text: string }>(),
      person && db.prepare("SELECT 1 FROM developers WHERE program = ? AND person = ?").bind(id, person).first(),
    ]);
    res.json({ ...program, canSave: !!developer, files: Object.fromEntries(files.results.map(f => [f.path, f.text])) });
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
