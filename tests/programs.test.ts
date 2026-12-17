import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import express from "express";
import { filesError, sameFiles } from "../src/client/editor/files.ts";
import { programs } from "../src/server/routes/programs.ts";

const folder = new URL("../migrations/", import.meta.url);

// just enough of D1 to run the real queries
function fakeD1(db: DatabaseSync) {
  const prepare = (sql: string, values: any[] = []): any => ({
    bind: (...v: any[]) => prepare(sql, v),
    first: async () => db.prepare(sql).get(...values) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...values) }),
    run: async () => prepare(sql, values).now(),
    now: () => ({ meta: { changes: Number(db.prepare(sql).run(...values).changes) } }),
  });
  return { prepare, batch: async (all: any[]) => {
    db.exec("BEGIN");
    try { const done = all.map(s => s.now()); db.exec("COMMIT"); return done; }
    catch (e) { db.exec("ROLLBACK"); throw e; }
  } } as any;
}

async function start() {
  const db = new DatabaseSync(":memory:");
  for (const file of readdirSync(folder).sort()) db.exec(readFileSync(new URL(file, folder), "utf8"));
  db.exec("INSERT INTO people (id, name) VALUES ('a', 'orbitkid'), ('b', 'mossy')");
  const server = express().use(programs(fakeD1(db), async req => req.get("who"))).listen(0);
  const call = async (method: string, path: string, who = "", body?: object) => {
    const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`, { method, headers: { who, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    return { status: res.status, data: await res.json() as any };
  };
  return { call, db, close: () => server.close() };
}
const files = { "index.html": "<p>hi \"there\" é</p>\n", "js/": "", "js/game.js": "1" };

test("make, open and save a program", async () => {
  const { call, db, close } = await start();
  assert.equal((await call("POST", "/", "", { name: "x", files })).status, 401);
  assert.equal((await call("POST", "/", "nameless", { name: "x", files })).status, 403);
  assert.equal((await call("POST", "/", "a", { name: "  ", files })).status, 400);
  assert.equal((await call("POST", "/", "a", { name: "x", files: { "../x": "" } })).status, 400);
  assert.equal((await call("POST", "/", "a", { name: "x", files: { a: "x".repeat(1_000_001) } })).status, 400);

  const made = (await call("POST", "/", "a", { name: " Space Dodge ", files })).data;
  const open = (who?: string) => call("GET", "/" + made.id, who);
  const { data } = await open("a");
  assert.deepEqual([data.name, data.by, data.canSave, data.files], ["Space Dodge", "orbitkid", true, files]);
  assert.equal((await open()).data.canSave, false);
  assert.equal((await call("GET", "/nope")).status, 404);

  const save = (who: string, base: unknown, files: object) => call("PUT", `/${made.id}/files`, who, { base, files });
  assert.equal((await save("b", made.updated, {})).status, 403);
  const saved = await save("a", made.updated, { "index.html": "new" });
  assert.equal(saved.status, 200);
  assert.deepEqual((await open()).data.files, { "index.html": "new" });

  // an old copy can't wipe out the new one until you say so
  const old = await save("a", made.updated, { "index.html": "old" });
  assert.deepEqual([old.status, old.data.updated], [409, saved.data.updated]);
  assert.deepEqual((await open()).data.files, { "index.html": "new" });
  assert.equal((await save("a", old.data.updated, { "index.html": "old" })).status, 200);

  const both = (await open()).data.updated;
  const two = await Promise.all([save("a", both, { a: "1" }), save("a", both, { a: "2" })]);
  assert.deepEqual(two.map(r => r.status).sort(), [200, 409]);
  assert.equal((await open()).data.files.a, two[0]!.status === 200 ? "1" : "2");
  assert.ok(Number(db.prepare("SELECT updated FROM developers").get()!.updated) > made.updated);
  close();
});

test("fork, rename and delete", async () => {
  const { call, close } = await start();
  const { id } = (await call("POST", "/", "a", { name: "Space Dodge", files })).data;
  assert.equal((await call("POST", `/${id}/fork`, "", {})).status, 401);
  assert.equal((await call("POST", "/nope/fork", "b", {})).status, 404);

  const copy = (await call("POST", `/${id}/fork`, "b", {})).data.id;
  const opened = (await call("GET", "/" + copy, "b")).data;
  assert.deepEqual([opened.name, opened.by, opened.fromId, opened.fromBy, opened.canSave, opened.isOwner, opened.files], ["Space Dodge", "mossy", id, "orbitkid", true, true, files]);
  assert.equal("owner" in opened, false);
  const changed = (await call("POST", `/${id}/fork`, "b", { files: { "index.html": "mine" } })).data.id;
  assert.deepEqual((await call("GET", "/" + changed)).data.files, { "index.html": "mine" });
  assert.equal((await call("POST", `/${id}/fork`, "b", { files: { "..": "" } })).status, 400);
  assert.deepEqual((await call("GET", "/" + id)).data.files, files);
  assert.equal((await call("GET", "/" + id)).data.forks, 2);
  assert.equal((await call("GET", `/${id}/forks`)).data.length, 2);

  for (const who of ["", "b"]) {
    assert.equal((await call("PATCH", "/" + id, who, { name: "x" })).status, 403);
    assert.equal((await call("DELETE", "/" + id, who)).status, 403);
  }
  assert.equal((await call("PATCH", "/" + id, "a", { name: " " })).status, 400);
  assert.equal((await call("PATCH", "/" + id, "a", { name: "New name" })).status, 200);
  assert.equal((await call("GET", "/" + copy)).data.fromName, "New name");
  assert.equal((await call("DELETE", "/" + id, "a")).status, 200);
  assert.equal((await call("GET", "/" + id)).status, 404);
  const left = (await call("GET", "/" + copy)).data;
  assert.deepEqual([left.isFork, left.fromId, left.files], [1, null, files]);
  close();
});

test("files from strangers get checked", () => {
  assert.equal(filesError(Object.entries(files)), undefined);
  assert.equal(filesError([["a/", ""], ["a/b/", ""], ["a/b/c.js", "x"]]), undefined);
  for (const bad of [[["", "x"]], [["/x", "x"]], [["a//b", "x"]], [["a/../b", "x"]], [["a", 5]], [["a/", "text"]], [["a", "\0"]], [["A.js", ""], ["a.js", ""]], [["a", ""], ["a/b", ""]], [["a", ""], ["a/", ""]]] as [string, unknown][][])
    assert.ok(filesError(bad), JSON.stringify(bad));
});

test("sameFiles", () => {
  const a = new Map([["x", "1"], ["y", ""]]);
  assert.ok(sameFiles(a, new Map([["y", ""], ["x", "1"]])));
  for (const b of [[["x", "1"]], [["x", "2"], ["y", ""]], [["x", "1"], ["z", ""]]] as [string, string][][]) assert.ok(!sameFiles(a, new Map(b)));
});
