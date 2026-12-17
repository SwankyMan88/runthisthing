// The server. Cloudflare sends files from public/ by itself, everything else comes here
import { httpServerHandler } from "cloudflare:node";
import { env } from "cloudflare:workers";
import express, { type ErrorRequestHandler } from "express";

const app = express();
app.disable("x-powered-by");

app.get("/api/health", async (_req, res) => {
  await env.DB.prepare("SELECT 1 FROM people LIMIT 1").all();
  res.json({ ok: true });
});

app.use("/api", (_req, res) => { res.status(404).json({ error: "Nothing here." }); });
app.use((_req, res) => { res.status(404).type("text").send("Page not found."); }); // TODO: a real page

const onError: ErrorRequestHandler = (error, _req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(500).json({ error: "Something broke on our end. Try again." });
};
app.use(onError);

app.listen(3000);
export default httpServerHandler({ port: 3000 });
