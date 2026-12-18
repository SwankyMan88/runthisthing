import { api } from "./account/account.ts";
import { cardGrid, toCard } from "./cards.ts";
import { $, esc, icon, show } from "./page.ts";

const q = new URLSearchParams(location.search).get("q")?.trim() ?? "";
const { data: me } = await api("/me");
show(me);
$("here").innerHTML = `${icon("search")}<input type="search" name="q" placeholder="Search" aria-label="Search" value="${esc(q)}" required>`;
if (!q) $("here").q.focus();
else {
  document.title = `${q} - RunThisThing`;
  const problem = document.querySelector("[role=alert]")!;
  const [people] = await Promise.all([
    api("/people?q=" + encodeURIComponent(q)),
    cardGrid($("sort"), $("page"), ["Top", "Recent"], async (sort, page) => {
      const { data, error } = await api(`/programs?sort=${sort.toLowerCase()}&page=${page}&q=${encodeURIComponent(q)}`);
      problem.textContent = error;
      return error ? undefined : { programs: data.programs.map(toCard), more: data.more };
    }),
  ]);
  problem.textContent ||= people.error;
  const found = people.data ?? [];
  $("people-box").hidden = !found.length;
  $("people").innerHTML = found.map((p: any) => `<li>${p.img ? `<img class="avatar" src="${p.img}" alt="">` : `<span class="avatar" aria-hidden="true">${esc(p.name[0].toUpperCase())}</span>`}
    <div><a href="/me?${encodeURIComponent(p.name)}">${esc(p.name)}</a>${p.bio ? `<p class="quiet">${esc(p.bio)}</p>` : ""}</div></li>`).join("");
  const any = $("page").querySelector(".card");
  if (any) $("programs-top").style.display = "";
  if (!any && !found.length && !problem.textContent) $("page").innerHTML = `<p class="quiet">Nothing found.</p>`;
}
