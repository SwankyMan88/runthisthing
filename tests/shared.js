// Fake data and the program screens' top for the test pages. Everything from page.ts works here too, without importing it
import * as page from "/src/client/page.ts";

const { $, esc, icon, pick, short } = page;

const art = (w, h, body) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`);
const programs = [
  ["Space Dodge", "orbitkid", 1284, 96, 3, art(200, 200, '<path fill="#12122b" d="M0 0h200v200H0z"/><g fill="#fff"><circle cx="30" cy="40" r="2"/><circle cx="160" cy="30" r="3"/><circle cx="60" cy="120" r="2"/><circle cx="175" cy="110" r="2"/></g><circle cx="140" cy="70" r="22" fill="#b98a5a"/><circle cx="50" cy="75" r="13" fill="#8c8c99"/><path fill="#ff5d5d" d="M100 130l20 45H80z"/>')],
  ["Hills (wide, gets cropped)", "pixelfern", 128400, 1520, 12, art(400, 200, '<path fill="#9fd8ff" d="M0 0h400v200H0z"/><circle cx="200" cy="60" r="26" fill="#ffd84d"/><path fill="#5aa552" d="M0 200q100-120 200-40t200-30v70z"/>')],
  ["A really long program name that won't fit", "someone-with-a-long-username", 7, 0, 1, art(200, 200, '<path fill="#fff" d="M0 0h200v200H0z"/><g fill="none" stroke="#222" stroke-width="4"><circle cx="100" cy="100" r="70"/><circle cx="100" cy="100" r="45"/><circle cx="100" cy="100" r="20"/></g>')],
  ["No thumbnail yet", "newperson", 0, 0, 1, ""],
];
const count = (icon, n, word) => `<span title="${n} ${word}"><svg role="img" aria-label="${word}"><use href="#${icon}"/></svg>${short.format(n)}</span>`;
const card = ([name, by, likes, forks, devs, img, id], state = "normal") => `<article class="card is-${state}" ${/disabled|loading/.test(state) ? "inert" : ""}>
  ${img ? `<img class="card-thumb" src="${img}" alt="">` : `<div class="card-thumb card-empty"><svg aria-hidden="true"><use href="#player-play"/></svg></div>`}
  <div class="card-info">
    <a class="card-name" href="${id ? "/program?" + id : "/run"}" title="${esc(name)}">${esc(name)}</a>
    <a class="card-by" href="/${id ? "me" : "profile"}?${by}">${by}</a>
    <div class="card-counts">${count("thumb-up", likes, "likes")}${count("git-fork", forks, "forks")}${count("users", devs, "developers")}</div>
  </div>
</article>`;

// load(sort, page) gives back { programs, more }, or nothing if it didn't work
const cardGrid = (row, box, sorts, load) => {
  box.innerHTML = `<div class="cards"></div><button class="btn btn-second show-more can-load" hidden><span>Show more</span></button>`;
  const [cards, more] = box.children;
  let sort, page, seen, latest;
  const next = async () => {
    const mine = latest = {};
    more.classList.add("is-loading");
    const got = await load(sort, page);
    if (latest !== mine) return; // you picked another sort since
    more.classList.remove("is-loading");
    if (!got) return;
    more.hidden = !got.more;
    if (!page) { cards.replaceChildren(); seen = new Set(); }
    // the list can move while you read it, so skip ones you already have
    const fresh = got.programs.filter(p => !p[6] || !seen.has(p[6]));
    for (const p of fresh) seen.add(p[6]);
    const from = cards.children.length;
    cards.insertAdjacentHTML("beforeend", fresh.map(p => card(p)).join(""));
    if (page++) cards.children[from]?.querySelector("a").focus({ preventScroll: true }); // keyboards carry on from the new ones
  };
  const start = by => { sort = by; page = 0; return next(); };
  row.innerHTML = sorts.map((by, i) => `<button class="btn${i ? "" : " is-selected"}" value="${by}" aria-pressed="${!i}"><span>${by}</span></button>`).join("");
  pick(row, b => {
    for (const other of row.children) other.ariaPressed = other === b;
    start(b.value);
  });
  more.onclick = next;
  return start(sorts[0]);
};
const sortHere = (all, sorts, step) => (by, page) => ({ programs: all.toSorted(sorts[by]).slice(page * step, (page + 1) * step), more: all.length > (page + 1) * step });
const toCard = p => [p.name, p.by, p.likes, p.forks, p.developers, p.img, p.id];

// more fake programs, delete later
const square = hue => art(24, 24, `<path fill="hsl(${hue} 60% 45%)" d="M0 0h24v24H0z"/><circle cx="12" cy="12" r="6" fill="#fff"/>`);
const mine = ["Space Dodge", "Hills", "Circles", "Snake but worse", "A really long program name that won't fit", "Untitled", "Clock", "Maze", "Paint", "Pong", "Fireworks", "Calculator", "Rain", "Tic tac toe"]
  .map((name, i) => [name, i === 5 ? "" : square(i * 47)]);

const fake = { name: "orbitkid", unread: 3 };
const fakes = { user: { ...fake, programs: mine.map(([name, img]) => ({ name, img })) }, fresh: { ...fake, programs: [] }, out: {} };
const show = (who, at) => page.show(fakes[who] ?? who, at);

const programTop = (selected, name, real) => {
  const tabs = [["Run", "player-play", "/run"], ["Code", "code", "/code"], ["Docs", "book", "/docs"], ["Discussion", "message-circle", "/discussion", 24], ["Forks", "git-fork", "/forks", 18], ["Suggestions", "git-pull-request", "#"], ["Developers", "users", "/developers", 5]]
    .filter(([tab]) => real ? real.tabs.includes(tab) : tab !== "Suggestions").map(([tab, image, to, n]) => [tab, image, real?.to(tab) ?? to, real ? real.counts[tab] : n]);
  const by = real?.by ?? "pixelfern";
  const share = `<button class="btn share"><span>${icon("share")}<span>Share</span></span></button>`;
  const forkCount = real ? real.counts.Forks || "" : 18;
  const send = `<span>${icon("git-pull-request")}Suggest changes</span>`;
  $("top").innerHTML = `
  <div class="program-top">
    <div class="program-name">
      <h1 id="name"></h1>
      <p class="quiet">by <a href="/${real ? "me" : "profile"}?${by}">${by}</a></p>
    </div>
    <div class="program-do">
      <button class="btn btn-second" id="like" aria-pressed="false"><span><svg aria-label="Thumbs-up"><use href="#thumb-up"/></svg><span id="likes">342</span></span></button>
      <button class="btn btn-second no-phone fork"><span>${icon("git-fork")}Fork ${forkCount}</span></button>
      ${real?.canSuggest ? `<button class="btn btn-second no-phone suggest">${send}</button>` : ""}
      <div class="no-phone">${share}${real?.canSave ? "" : `<button class="btn btn-icon report" aria-label="Report" title="Report">${icon("flag")}</button>`}</div>
      <details class="more ${real?.isOwner || !real?.canSave ? "" : "phone"}" id="more-do">
        <summary class="btn btn-icon" aria-label="More">${icon("dots")}</summary>
        <div>
          <button class="btn when-small fork"><span>${icon("git-fork")}Fork ${forkCount}</span></button>
          ${real?.canSuggest ? `<button class="btn when-small suggest">${send}</button>` : ""}
          ${share.replace("share", "when-small share")}
          ${real?.isOwner ? `<button class="btn" id="rename"><span>Rename</span></button><button class="btn" id="delete"><span>${icon("trash")}Delete</span></button>` : real?.canSave ? "" : `<button class="btn report"><span>${icon("flag")}Report</span></button>`}
        </div>
      </details>
    </div>
  </div>

  <nav class="tabs program-tabs" aria-label="Program">
    ${tabs.map(([tab, image, to, n]) => `<a class="btn ${tab === selected ? "is-selected" : ""}" ${tab === selected ? 'aria-current="page"' : ""} href="${to}" aria-label="${tab}${n ? `, ${n}` : ""}" title="${tab}"><span>${icon(image)}<span class="word">${tab}<span class="quiet">${n ? " " + n : ""}</span></span></span></a>`).join("")}
  </nav>`;
  $("name").textContent = name;
  const like = $("like"), others = real ? real.likes - real.liked : 342;
  const setLike = on => {
    like.classList.toggle("is-selected", on);
    like.ariaPressed = on;
    $("likes").textContent = short.format(others + on);
  };
  setLike(!!real?.liked);
  like.disabled = !!real?.canSave;
  let waiting;
  like.onclick = async () => {
    if (waiting) return;
    waiting = true;
    const on = like.ariaPressed !== "true";
    setLike(on);
    if (real && !await real.onLike(on)) setLike(!on);
    waiting = false;
  };
  for (const b of document.querySelectorAll(".share")) b.onclick = async () => {
    await navigator.clipboard.writeText(location.href);
    b.querySelector("span span").textContent = "Copied";
    setTimeout(() => b.querySelector("span span").textContent = "Share", 2000);
  };
  addEventListener("click", e => { if (!$("more-do").contains(e.target)) $("more-do").open = false; });
};

Object.assign(globalThis, page, { art, square, programs, card, cardGrid, sortHere, toCard, mine, show, programTop });
