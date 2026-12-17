// Forking, renaming, deleting and suggesting changes
import { api } from "../account/account.ts";

// fill puts people's words in, since they can't go in the html
function ask(html: string, fill: (box: HTMLDialogElement) => void) {
  const box = document.createElement("dialog");
  box.className = "ask";
  box.innerHTML = `<form method="dialog">${html}</form>`;
  fill(box);
  document.body.append(box);
  box.showModal();
  return new Promise<HTMLDialogElement | undefined>(done => box.onclose = () => { box.remove(); done(box.returnValue === "yes" ? box : undefined); });
}
const buttons = (word: string, kind: string) => `<button class="btn btn-second" formnovalidate value=""><span>Cancel</span></button><button class="btn ${kind}" value="yes"><span>${word}</span></button>`;

/** Gives back the name, or nothing if they cancel */
export async function askName(label: string, start = "") {
  const box = await ask(`<label class="ask-name">${label} <input name="name" required maxlength="100" pattern=".*\\S.*" title="Type a name" autocomplete="off"></label>${buttons("Save", "btn-main")}`, box => {
    box.querySelector("input")!.value = start;
    // Enter would press Cancel, since it's first
    box.querySelector("input")!.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); box.querySelector<HTMLElement>("[value=yes]")!.click(); } };
  });
  return box?.querySelector("input")!.value.trim();
}

/** base is the files you changed, if you changed any before forking */
export const fork = (id: string, files?: object, base?: object) => api(`/programs/${id}/fork`, { files, base });

/** note is what you said last time, if you already sent one and it's still open */
export async function suggest(id: string, name: string, note: string | null) {
  const box = await ask(`<label class="ask-name"><span></span> <textarea name="note" rows="4" required maxlength="500" placeholder="What did you change?"></textarea></label>${buttons(note ? "Send again" : "Send", "btn-main")}`, box => {
    box.querySelector("label span")!.textContent = note ? `Send your newest changes to ${name}` : `Suggest your changes to ${name}`;
    box.querySelector("textarea")!.value = note ?? "";
  });
  return box && api(`/programs/${id}/suggest`, { note: box.querySelector("textarea")!.value });
}

export async function rename(id: string, name: string) {
  const to = await askName("Rename your program", name);
  return to && to !== name ? { ...await api("/programs/" + id, { name: to }, "PATCH"), name: to } : undefined;
}

export async function remove(id: string, name: string) {
  const sure = await ask(`<p class="ask-name">Delete <b></b>? Its comments go too, and you can't undo this. Forks other people made will stay.</p>${buttons("Delete", "btn-danger")}`, box => box.querySelector("b")!.textContent = name);
  return sure && api("/programs/" + id, undefined, "DELETE");
}
