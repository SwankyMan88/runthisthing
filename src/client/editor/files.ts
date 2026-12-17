// A program's files. Keys are paths, and folders end with a slash and have no text
export type Files = ReadonlyMap<string, string>;

export const isFolder = (path: string) => path.endsWith("/");
export const parentOf = (path: string) => path.slice(0, path.lastIndexOf("/", path.length - 2) + 1);
export const nameOf = (path: string) => path.slice(parentOf(path).length).replace("/", "");

/** True if path is the target, or is somewhere inside it */
export const isIn = (path: string, target: string) => path === target || (isFolder(target) && path.startsWith(target));
export const movePath = (path: string, from: string, to: string) => isIn(path, from) ? to + path.slice(from.length) : path;

/** What's directly in a folder, folders first. "" is the top */
export function list(files: Files, folder: string) {
  const found = new Set<string>();
  for (const path of files.keys()) {
    if (path === folder || !path.startsWith(folder)) continue;
    const end = path.indexOf("/", folder.length);
    found.add(end < 0 ? path : path.slice(0, end + 1));
  }
  return [...found].sort((a, b) => +isFolder(b) - +isFolder(a) || nameOf(a).localeCompare(nameOf(b), undefined, { numeric: true }));
}

// folders stay around after their last file leaves
const keep = (files: Map<string, string>, folder: string) => folder ? files.set(folder, "") : files;

export const add = (files: Files, path: string) => new Map(files).set(path, "");
export const remove = (files: Files, path: string) =>
  keep(new Map([...files].filter(([p]) => !isIn(p, path))), parentOf(path));
export const move = (files: Files, from: string, to: string) =>
  keep(new Map([...files].map(([p, text]) => [movePath(p, from, to), text])), parentOf(from));

/** Why a name can't be used, or undefined if it's fine. a/b.js makes the folder too */
export function nameError(files: Files, folder: string, name: string, self?: string) {
  const parts = name.split("/");
  if (!name.trim()) return "Type a name.";
  if (name.length > 200) return "That name is too long.";
  if (parts.some(p => !p || p !== p.trim() || p === "." || p === ".." || /[\\:*?"<>|\x00-\x1f]/.test(p))) return "That name won't work. Try letters, numbers, dots and dashes.";
  const all = [...files.keys()].filter(p => !self || !isIn(p, self)).map(p => p.toLowerCase());
  const path = (folder + name).toLowerCase();
  if (all.some(p => p === path || p.startsWith(path + "/"))) return `${name} already exists here.`;
  const inFile = parts.slice(0, -1).map((_, i) => parts.slice(0, i + 1).join("/")).find(p => all.includes((folder + p).toLowerCase()));
  if (inFile) return `${inFile} is a file, not a folder.`;
}
