// Runs inside every program. Sends us its console, and its size if it's only a canvas
const code = `(() => {
  const send = data => parent.postMessage(data, "*");
  const text = a => {
    try { return typeof a === "string" ? a : a instanceof Error ? String(a) : JSON.stringify(a) ?? String(a); }
    catch { return String(a); }
  };
  const say = (type, ...a) => send({ type, text: a.map(text).join(" ") });
  for (const type of ["log", "info", "warn", "error"]) {
    const old = console[type];
    console[type] = (...a) => { old(...a); say(type, ...a); };
  }
  addEventListener("error", ({ target: t, message, filename, lineno }) => t === window
    ? send({ type: "error", text: message, file: filename, line: lineno })
    : say("error", "Couldn't load " + (t.getAttribute("src") ?? t.getAttribute("href"))), true);
  addEventListener("unhandledrejection", e => say("error", e.reason));

  let canvas;
  const size = () => {
    const { width, height } = canvas?.getBoundingClientRect() ?? {};
    send({ type: "size", w: Math.ceil(width), h: Math.ceil(height) });
  };
  const watch = new ResizeObserver(size);
  const look = () => {
    const all = [...document.body.childNodes].filter(n => n.nodeType === 1 ? !n.matches("script, style, link, meta, title, template") : n.nodeType === 3 && n.data.trim());
    const only = all.length === 1 && all[0].nodeName === "CANVAS" ? all[0] : null;
    if (only === canvas) return;
    watch.disconnect();
    canvas = only;
    document.documentElement.style.overflow = canvas ? "hidden" : "";
    document.body.style.margin = canvas ? "0" : "";
    if (canvas) { canvas.style.display = "block"; watch.observe(canvas); }
    size();
  };
  addEventListener("DOMContentLoaded", () => {
    look();
    new MutationObserver(look).observe(document.body, { childList: true });
  });
})()`;

// one line so line numbers in errors stay right, and after the doctype so it still counts
const tag = `<script>${code.replace(/\n\s*/g, " ")}</script>`;
export const withSpy = (html: string) => html.replace(/^(\s*<!doctype[^>]*>)?/i, found => found + tag);
