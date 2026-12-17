// The Save button. Anything you haven't saved stays in your browser, even if you close the tab
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../account/account.ts";
import { sameFiles, type Files } from "./files.ts";

export type Saved = {
  id?: string; // none yet if it's a new program
  updated: number;
  files: Files;
  signedIn: boolean;
  canSave: boolean;
  signUp: string; // address
  open: (id: string) => void;
};
type Draft = { base: number; files: Record<string, string> };
const keyFor = (id = "new") => "unsaved " + id;

export function readDraft(id?: string): Draft | undefined {
  try {
    const draft = JSON.parse(localStorage.getItem(keyFor(id))!);
    return draft?.files ? draft : undefined;
  } catch {}
}

export function useSaving(files: Files, start?: Saved, draft?: Draft) {
  const [saved, setSaved] = useState(start?.files);
  const [base, setBase] = useState(draft?.base ?? start?.updated ?? 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [newer, setNewer] = useState(draft && start && draft.base !== start.updated ? start.updated : 0); // it got saved somewhere else since you started
  const [restored, setRestored] = useState(!!draft);
  const [naming, setNaming] = useState(false);
  const key = keyFor(start?.id);
  const changed = !!saved && !sameFiles(files, saved);

  const now = useRef({ files, base, changed, lost: false, over: false }); // over means this page is going away, so stop keeping things
  Object.assign(now.current, { files, base, changed });
  const keep = () => {
    const { files, base, over } = now.current;
    const changed = now.current.changed && !over;
    now.current.lost = false;
    try {
      if (changed) localStorage.setItem(key, JSON.stringify({ base, files: Object.fromEntries(files) }));
      else localStorage.removeItem(key);
    } catch { now.current.lost = changed; } // it's full or turned off
  };

  useEffect(() => {
    if (!start) return;
    const timer = setTimeout(keep, 500);
    return () => clearTimeout(timer);
  }, [files, saved, base]);

  const save = async (name?: string, over = base) => {
    if (!start || busy) return;
    if (!start.signedIn) return setError("no account");
    if (!start.canSave) return setError("You can't save to someone else's program.");
    if (!start.id && !name) return setNaming(true);
    if (start.id && !changed) return;
    setBusy(true);
    setError("");
    const body = { files: Object.fromEntries(files) };
    const { data, error } = start.id ? await api(`/programs/${start.id}/files`, { ...body, base: over }, "PUT") : await api("/programs", { ...body, name });
    setBusy(false);
    if (error) {
      if (data.updated) setNewer(data.updated);
      else setError(error);
      return;
    }
    setNewer(0);
    setRestored(false);
    if (!start.id) {
      now.current.over = true;
      keep();
      return start.open(data.id);
    }
    setSaved(files); // what got sent, you might have typed more since
    setBase(data.updated);
  };

  const latest = useRef(save);
  latest.current = save;
  useEffect(() => {
    if (!start) return;
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "s") return;
      e.preventDefault();
      void latest.current();
    };
    const onLeave = (e: BeforeUnloadEvent) => { keep(); if (now.current.lost) e.preventDefault(); };
    addEventListener("keydown", onKey);
    addEventListener("pagehide", keep);
    addEventListener("beforeunload", onLeave);
    return () => { removeEventListener("keydown", onKey); removeEventListener("pagehide", keep); removeEventListener("beforeunload", onLeave); };
  }, []);

  if (!start) return {};

  const throwAway = () => {
    now.current.over = true;
    keep();
    location.reload();
  };
  const sendName = (e: FormEvent<HTMLFormElement>) => {
    if ((e.nativeEvent as SubmitEvent).submitter?.dataset.send) void save(String(new FormData(e.currentTarget).get("name")).trim());
  };

  return {
    button: (start.canSave || !start.id) && (
      <button className={"btn btn-main can-load save" + (busy ? " is-loading" : "")} disabled={!!start.id && !changed} title="Save (Ctrl+S)" onClick={() => save()}>
        <span>{start.id && !changed ? "Saved" : "Save"}</span>
      </button>
    ),
    note: <>
      {newer ? (
        <p className="save-note" role="alert">A newer version was saved after you opened this. <button className="link" onClick={throwAway}>Open the newer one</button> <button className="link" onClick={() => save(undefined, newer)}>Save mine over it</button></p>
      ) : error ? (
        <p className="save-note" role="alert">{error === "no account" ? <><a href={start.signUp}>Sign in</a> to save. Your code will still be here.</> : error}</p>
      ) : restored && changed && (
        <p className="save-note">{start.id ? "These are changes you haven't saved." : "This is what you were working on."} <button className="link" onClick={throwAway}>{start.id ? "Go back to the saved version" : "Start over"}</button></p>
      )}
      {naming && (
        <dialog className="ask" ref={d => { if (d && !d.open) d.showModal(); }} aria-label="Name your program" onClose={() => setNaming(false)}>
          <form method="dialog" className="name-it" onSubmit={sendName}>
            <label>Name your program <input name="name" required maxLength={100} pattern=".*\S.*" title="Type a name" autoComplete="off" /></label>
            <button className="btn btn-second" formNoValidate type="button" onClick={() => setNaming(false)}><span>Cancel</span></button>
            <button className="btn btn-main" data-send="yes"><span>Save</span></button>
          </form>
        </dialog>
      )}
    </>,
  };
}
