import type { Program } from "../runner.ts";
import type { Files } from "./files.ts";

const types = new Map([["js", "text/javascript"], ["mjs", "text/javascript"], ["css", "text/css"], ["json", "application/json"], ["html", "text/html"], ["svg", "image/svg+xml"]]);

// TODO: goes away once programs run from runthisthing.dev with real files. Until then, files
// linked from index.html are swapped for data: addresses. Imports between js files won't work
export function build(name: string, files: Files): Program {
  const names = new Map([["about:srcdoc", "index.html"]]);
  const html = (files.get("index.html") ?? "<p>Add an index.html file to run this program.</p>")
    .replace(/\b(src|href)=(["'])(?:\.?\/)?([^"']+)\2/g, (all, attribute, quote, path) => {
      const text = files.get(path);
      if (text === undefined) return all;
      const type = types.get(path.split(".").pop().toLowerCase()) ?? "text/plain";
      const url = `data:${type};charset=utf-8,${encodeURIComponent(text).replaceAll("'", "%27")}`;
      names.set(url, path);
      return `${attribute}=${quote}${url}${quote}`;
    });
  return { name, html, names };
}
