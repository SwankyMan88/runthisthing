// The Reports page, for moderators
import { api } from "./account/account.ts";
import { $, ago, esc, icon, leave, personLink, show } from "./page.ts";

const { data: me } = await api("/me");
if (!me.name) await leave("/account?next=/reports");
show(me);

const nothing = `<p class="quiet">No reports.</p>`;
const { data, error } = await api("/reports");
if (error) $("list").textContent = error;
else if (!data.length) $("list").innerHTML = nothing;

const person = (name: string) => personLink(name); // usernames, since two people can have the same nickname
const what = (r: any) => (({
  comment: () => `Comment by ${person(r.by ?? "")} on <a href="${r.onProgram ? `/program?${r.onProgram}&discussion` : "/"}#comment-${r.target}">${r.onProgram ? "a program" : "a post"}</a>`,
  post: () => `<a href="/#post-${r.target}">Post</a> by ${person(r.by)}`,
  program: () => `<a href="/program?${r.target}">${esc(r.name)}</a> by ${person(r.by)}`,
  person: () => `Profile of ${person(r.name)}`,
  team: () => `Team <a href="/team?${encodeURIComponent(r.name)}">${esc(r.name)}</a>${r.by ? ` led by ${person(r.by)}` : ""}`,
  suggestion: () => `<a href="/program?${r.suggestedTo}&suggestions&${r.target}">Suggestion</a> by ${person(r.by)}`,
  site: () => `Let programs load from <b>${esc(r.target)}</b>`,
}) as Record<string, () => string>)[r.kind]!();
const removeWord: Record<string, string> = { comment: "Delete", post: "Delete", program: "Delete", person: "Clear profile", team: "Delete", suggestion: "Delete" };

// what moderators say to each other, loaded when you open it
const talk = (row: HTMLElement, kind: string, target: string, count: number) => {
  const box = document.createElement("details"), at = `/notes/${kind}/${encodeURIComponent(target)}`;
  box.className = "talk";
  box.innerHTML = `<summary class="btn"><span>${icon("message-circle")}<span>Discussion${count ? " " + count : ""}</span></span></summary><div></div>
    <form><textarea name="text" rows="2" maxlength="2000" aria-label="Comment" required></textarea><button class="btn btn-second can-load"><span>Send</span></button></form><p class="account-error" role="alert"></p>`;
  const form = box.querySelector("form")!, b = form.querySelector("button")!, problem = box.querySelector("[role=alert]")!;
  const load = async () => {
    const { data, error } = await api(at);
    problem.textContent = error;
    if (error) return;
    box.querySelector("summary span span")!.textContent = "Discussion" + (data.length ? " " + data.length : "");
    box.querySelector("div")!.innerHTML = data.map((n: any) => `<div class="comment"><div class="comment-body"><div class="comment-top"><span>${n.by ? person(n.by) : "Deleted account"}</span><span class="quiet">${ago(new Date(n.created))}</span></div><p class="said">${esc(n.text)}</p></div></div>`).join("");
  };
  box.ontoggle = () => { if (box.open) void load(); };
  form.onsubmit = async e => {
    e.preventDefault();
    if (b.classList.contains("is-loading")) return;
    b.classList.add("is-loading");
    const { error } = await api(at, { text: form.text.value });
    b.classList.remove("is-loading");
    problem.textContent = error;
    if (!error) { form.reset(); await load(); }
  };
  row.querySelector(".comment-body")!.append(box);
};

const date = (n: number) => new Date(n).toLocaleDateString(undefined, { dateStyle: "long" });
const usernames = async () => {
  const { data } = await api("/usernames");
  if (!Array.isArray(data)) return;
  $("usernames-box").hidden = !data.length;
  $("usernames").replaceChildren(...data.map((r: any) => {
    const row = document.createElement("article"), mine = r.votes.find((v: any) => v.name === me.name)?.yes;
    row.className = "comment";
    row.innerHTML = `<div class="comment-body">
      <div class="comment-top"><span>${person(r.by)} wants ${person(r.name)}</span><span class="quiet">${ago(new Date(r.created))}</span></div>
      <p class="said">${esc(r.why)}</p>
      <ul class="quiet"><li>Last used ${date(r.used)}</li><li>Joined ${date(r.joined)}</li><li>${r.programs} ${r.programs === 1 ? "program" : "programs"}</li>${r.votes.map((v: any) => `<li><b>${v.yes ? "Yes" : "No"}</b>: ${esc(v.name)}</li>`).join("")}</ul>
      ${r.ready ? `<p>Changes hands after ${date(r.ready)}</p>` : `<div class="program-do">${[["yes", "Yes", 1], ["no", "No", 0]].map(([value, word, n]) => `<button class="btn btn-second can-load${mine === n ? " is-selected" : ""}" value="${value}" aria-pressed="${mine === n}"><span>${word}</span></button>`).join("")}</div>`}
      <p class="account-error" role="alert"></p>
    </div>`;
    if (!r.ready) row.querySelector<HTMLElement>(".program-do")!.onclick = async e => {
      const b = (e.target as Element).closest<HTMLButtonElement>(".btn");
      if (!b || row.querySelector(".is-loading")) return;
      b.classList.add("is-loading");
      const { error } = await api(`/usernames/${r.id}/vote`, { yes: b.value === "yes" });
      b.classList.remove("is-loading");
      if (error) row.querySelector("[role=alert]")!.textContent = error;
      else await usernames();
    };
    talk(row, "username", String(r.id), r.notes);
    return row;
  }));
};

const suspended = async () => {
  const { data } = await api("/suspensions");
  $("locked").hidden = !data.length;
  if (!Array.isArray(data)) return;
  $("suspended").innerHTML = data.map((s: any) => `<li><span class="avatar" aria-hidden="true">${esc(s.name[0].toUpperCase())}</span>
    <div>${person(s.name)} <span class="quiet">${s.until ? "Until " + new Date(s.until).toLocaleDateString(undefined, { dateStyle: "long" }) : "Until lifted"}${s.by ? " by " + esc(s.by) : ""}</span></div>
    <button class="btn btn-second can-load" value="${esc(s.name)}"><span>Lift</span></button></li>`).join("");
};
if (me.moderator) { suspended(); usernames(); }
$("suspended").onclick = async (e: Event) => {
  const b = (e.target as Element).closest<HTMLButtonElement>(".btn");
  if (!b || b.classList.contains("is-loading")) return;
  b.classList.add("is-loading");
  await api(`/suspensions/${encodeURIComponent(b.value)}`, undefined, "DELETE");
  suspended();
};

for (const r of Array.isArray(data) ? data : []) {
  const row: HTMLElement = $("list").appendChild(document.createElement("article"));
  row.className = "comment";
  row.innerHTML = `<div class="comment-body">
    <div class="comment-top"><span>${r.gone || r.deleted ? `Already gone${r.by ? `, by ${person(r.by)}` : ""}` : what(r)}</span>
      <span class="quiet">${r.count} ${r.kind === "site" ? "request" : "report"}${r.count === 1 ? "" : "s"} · ${ago(new Date(r.last))}${r.saved ? " · Copy saved" : ""}</span></div>
    <p class="said"></p>
    <ul class="quiet">${r.said.map((s: any) => `<li><b>${esc(s.reason)}</b>${s.details ? ": " + esc(s.details) : ""}</li>`).join("")}</ul>
    <div class="program-do">
      ${r.gone || r.deleted || r.kind === "site" ? "" : `<button class="btn btn-danger can-load" value="remove"><span>${removeWord[r.kind]}</span></button>`}
      ${r.kind === "person" && !r.gone ? `<button class="btn btn-danger can-load" value="account"><span>Delete account</span></button><button class="btn btn-second can-load" value="name"><span>Reset username</span></button>` : ""}
      ${r.kind === "site" || ((r.gone || r.deleted) && !r.by) ? "" : `<button class="btn btn-second can-load" value="suspend"><span>Suspend</span></button>`}
      <button class="btn btn-second can-load" value="keep"><span>${r.gone || r.deleted || r.kind === "site" ? "Close" : "Keep it"}</span></button>
    </div>
    <p class="account-error" role="alert"></p>
  </div>`;
  const said = row.querySelector<HTMLElement>(".said")!;
  said.textContent = r.text ?? "";
  said.hidden = !r.text;
  talk(row, r.kind, r.target, r.notes);
  row.querySelector<HTMLElement>(".program-do")!.onclick = async e => {
    const b = (e.target as Element).closest<HTMLButtonElement>(".btn");
    if (!b || b.classList.contains("is-loading")) return;
    const remove = ["account", "name"].includes(b.value) ? b.value : b.value === "remove", only = b.value === "suspend", form = $("sure").querySelector("form"), send: Record<string, unknown> = { remove };
    if (b.value !== "keep") {
      $("sure-text").textContent = only ? `Suspend ${r.kind === "person" ? r.name ?? r.by : r.by}?` : remove === "account" ? `Delete ${r.name}'s account and everything they made? You can't undo this.`
        : remove === "name" ? `Give ${r.name} a random username?` : r.kind === "person" ? `Clear ${r.name}'s nickname, picture, banner and bio?` : `Delete this ${r.kind} for everyone? You can't undo this.`;
      $("sure-do").textContent = only ? "Suspend" : remove === "account" ? "Delete account" : remove === "name" ? "Reset username" : removeWord[r.kind];
      form.reset();
      form.suspend.required = only;
      form.suspend.options[0].text = only ? "" : "No";
      $("length").hidden = remove === "account";
      $("copy").hidden = !!(r.gone || r.deleted);
      $("sure").returnValue = "";
      $("sure").showModal();
      const yes = await new Promise(done => $("sure").onclose = () => done($("sure").returnValue === "yes"));
      if (!yes) return;
      if (form.suspend.value) send.suspend = +form.suspend.value;
      send.copy = form.copy.checked;
    }
    b.classList.add("is-loading");
    const { error } = await api(`/reports/${r.kind}/${encodeURIComponent(r.target)}`, send);
    b.classList.remove("is-loading");
    if (error) row.querySelector("[role=alert]")!.textContent = error;
    else { row.remove(); suspended(); }
    if (!$("list").children.length) $("list").innerHTML = nothing;
  };
}
