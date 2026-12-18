// Header, sidebar, icons and fake data for the test pages. Icons are from tabler/tabler-icons (MIT)

document.body.insertAdjacentHTML("afterbegin", `<svg style="display: none">
  <symbol id="player-play" viewBox="0 0 24 24"><path d="M7 4v16l13 -8l-13 -8"/></symbol>
  <symbol id="git-pull-request" viewBox="0 0 24 24"><path d="M4 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M4 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M16 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M6 8l0 8"/><path d="M11 6h5a2 2 0 0 1 2 2v8"/><path d="M14 9l-3 -3l3 -3"/></symbol>
  <symbol id="git-fork" viewBox="0 0 24 24"><path d="M10 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M5 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M15 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M7 8v2a2 2 0 0 0 2 2h6a2 2 0 0 0 2 -2v-2"/><path d="M12 12l0 4"/></symbol>
  <symbol id="thumb-up" viewBox="0 0 24 24"><path d="M7 11v8a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1v-7a1 1 0 0 1 1 -1h3a4 4 0 0 0 4 -4v-1a2 2 0 0 1 4 0v5h3a2 2 0 0 1 2 2l-1 5a2 3 0 0 1 -2 2h-7a3 3 0 0 1 -3 -3"/></symbol>
  <symbol id="users" viewBox="0 0 24 24"><path d="M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"/><path d="M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/><path d="M21 21v-2a4 4 0 0 0 -3 -3.85"/></symbol>
  <symbol id="menu-2" viewBox="0 0 24 24"><path d="M4 6l16 0"/><path d="M4 12l16 0"/><path d="M4 18l16 0"/></symbol>
  <symbol id="search" viewBox="0 0 24 24"><path d="M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0"/><path d="M21 21l-6 -6"/></symbol>
  <symbol id="plus" viewBox="0 0 24 24"><path d="M12 5l0 14"/><path d="M5 12l14 0"/></symbol>
  <symbol id="bell" viewBox="0 0 24 24"><path d="M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6"/><path d="M9 17v1a3 3 0 0 0 6 0v-1"/></symbol>
  <symbol id="news" viewBox="0 0 24 24"><path d="M16 6h3a1 1 0 0 1 1 1v11a2 2 0 0 1 -4 0v-13a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1v12a3 3 0 0 0 3 3h11"/><path d="M8 8l4 0"/><path d="M8 12l4 0"/><path d="M8 16l4 0"/></symbol>
  <symbol id="world" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M3.6 9h16.8"/><path d="M3.6 15h16.8"/><path d="M11.5 3a17 17 0 0 0 0 18"/><path d="M12.5 3a17 17 0 0 1 0 18"/></symbol>
  <symbol id="x" viewBox="0 0 24 24"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></symbol>
  <symbol id="trash" viewBox="0 0 24 24"><path d="M4 7l16 0"/><path d="M10 11l0 6"/><path d="M14 11l0 6"/><path d="M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12"/><path d="M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3"/></symbol>
  <symbol id="circle-x" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/><path d="M10 10l4 4m0 -4l-4 4"/></symbol>
  <symbol id="alert-triangle" viewBox="0 0 24 24"><path d="M12 9v4"/><path d="M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0"/><path d="M12 16h.01"/></symbol>
  <symbol id="info-circle" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0"/><path d="M12 9h.01"/><path d="M11 12h1v4h1"/></symbol>
  <symbol id="circle-check" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/><path d="M9 12l2 2l4 -4"/></symbol>
  <symbol id="player-stop" viewBox="0 0 24 24"><path d="M5 7a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2l0 -10"/></symbol>
  <symbol id="refresh" viewBox="0 0 24 24"><path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/></symbol>
  <symbol id="maximize" viewBox="0 0 24 24"><path d="M4 8v-2a2 2 0 0 1 2 -2h2"/><path d="M4 16v2a2 2 0 0 0 2 2h2"/><path d="M16 4h2a2 2 0 0 1 2 2v2"/><path d="M16 20h2a2 2 0 0 0 2 -2v-2"/></symbol>
  <symbol id="share" viewBox="0 0 24 24"><path d="M3 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M15 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M15 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M8.7 10.7l6.6 -3.4"/><path d="M8.7 13.3l6.6 3.4"/></symbol>
  <symbol id="flag" viewBox="0 0 24 24"><path d="M5 5a5 5 0 0 1 7 0a5 5 0 0 0 7 0v9a5 5 0 0 1 -7 0a5 5 0 0 0 -7 0v-9"/><path d="M5 21v-7"/></symbol>
  <symbol id="terminal-2" viewBox="0 0 24 24"><path d="M8 9l3 3l-3 3"/><path d="M13 15l3 0"/><path d="M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2l0 -12"/></symbol>
  <symbol id="chevron-down" viewBox="0 0 24 24"><path d="M6 9l6 6l6 -6"/></symbol>
  <symbol id="code" viewBox="0 0 24 24"><path d="M7 8l-4 4l4 4"/><path d="M17 8l4 4l-4 4"/><path d="M14 4l-4 16"/></symbol>
  <symbol id="book" viewBox="0 0 24 24"><path d="M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0"/><path d="M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0"/><path d="M3 6l0 13"/><path d="M12 6l0 13"/><path d="M21 6l0 13"/></symbol>
  <symbol id="message-circle" viewBox="0 0 24 24"><path d="M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1"/></symbol>
  <symbol id="dots" viewBox="0 0 24 24"><path d="M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/></symbol>
  <symbol id="heart-handshake" viewBox="0 0 24 24"><path d="M19.5 12.572l-7.5 7.428l-7.5 -7.428a5 5 0 1 1 7.5 -6.566a5 5 0 1 1 7.5 6.572"/><path d="M12 6l-3.293 3.293a1 1 0 0 0 0 1.414l.543 .543c.69 .69 1.81 .69 2.5 0l1 -1a3.182 3.182 0 0 1 4.5 0l2.25 2.25"/><path d="M12.5 15.5l2 2"/><path d="M15 13l2 2"/></symbol>
  <symbol id="history" viewBox="0 0 24 24"><path d="M12 8l0 4l2 2"/><path d="M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5"/></symbol>
  <symbol id="scale" viewBox="0 0 24 24"><path d="M7 20l10 0"/><path d="M6 6l6 -1l6 1"/><path d="M12 3l0 17"/><path d="M9 12l-3 -6l-3 6a3 3 0 0 0 6 0"/><path d="M21 12l-3 -6l-3 6a3 3 0 0 0 6 0"/></symbol>
  <symbol id="file-text" viewBox="0 0 24 24"><path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2"/><path d="M9 9l1 0"/><path d="M9 13l6 0"/><path d="M9 17l6 0"/></symbol>
  <symbol id="user" viewBox="0 0 24 24"><path d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0"/><path d="M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2"/></symbol>
  <symbol id="users-group" viewBox="0 0 24 24"><path d="M10 13a2 2 0 1 0 4 0a2 2 0 0 0 -4 0"/><path d="M8 21v-1a2 2 0 0 1 2 -2h4a2 2 0 0 1 2 2v1"/><path d="M15 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0"/><path d="M17 10h2a2 2 0 0 1 2 2v1"/><path d="M5 5a2 2 0 1 0 4 0a2 2 0 0 0 -4 0"/><path d="M3 13v-1a2 2 0 0 1 2 -2h2"/></symbol>
  <symbol id="settings" viewBox="0 0 24 24"><path d="M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065"/><path d="M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/></symbol>
  <symbol id="shield" viewBox="0 0 24 24"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3"/></symbol>
  <symbol id="logout" viewBox="0 0 24 24"><path d="M14 8v-2a2 2 0 0 0 -2 -2h-7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2 -2v-2"/><path d="M9 12h12l-3 -3"/><path d="M18 15l3 -3"/></symbol>
</svg>`);

const $ = id => document.getElementById(id);
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const header = user => `<header class="header">
  <div>
    <button class="btn btn-icon" id="menu" aria-label="Menu" aria-controls="side">${icon("menu-2")}</button>
    <a class="logo" href="news.html" aria-label="RunThisThing"><svg viewBox="14 4 770 186" aria-hidden="true"><use href="../public/logo.svg#logo"/></svg></a>
  </div>
  <form class="search" role="search" action="search.html">
    ${icon("search")}<input type="search" name="q" placeholder="Search" aria-label="Search" value="${esc(new URLSearchParams(location.search).get("q") ?? "")}" required>
  </form>
  <div>
    <a class="btn btn-icon phone" href="search.html" aria-label="Search">${icon("search")}</a>
    <a class="btn ${user ? "btn-main" : "btn-second"} no-phone" href="program.html?new"><span>${icon("plus")}New program</span></a>
    ${user ? `<a class="btn btn-main btn-icon phone" href="program.html?new" aria-label="New program">${icon("plus")}</a>
    <details class="more notes" id="notes">
      <summary class="btn btn-icon" aria-label="Notifications${user.unread ? `, ${user.unread} new` : ""}">${icon("bell")}${user.unread ? `<span class="badge">${Math.min(user.unread, 99)}</span>` : ""}</summary>
      <div id="notes-list" aria-live="polite"></div>
    </details>
    <details class="more" id="you">
      <summary class="btn btn-icon" aria-label="You${user.reports ? `, ${user.reports} open reports` : ""}">${user.img ? `<img class="avatar" src="${user.img}" alt="">` : `<span class="avatar">${user.name[0].toUpperCase()}</span>`}${user.reports ? `<span class="badge">${Math.min(user.reports, 99)}</span>` : ""}</summary>
      <div>
        <a class="btn" href="${user.real ? "me" : "profile"}.html"><span>${icon("user")}<span class="cut">${esc(user.name)}</span></span></a>
        <a class="btn" href="teams.html"><span>${icon("users-group")}Teams</span></a>
        <a class="btn" href="settings.html"><span>${icon("settings")}Settings</span></a>
        ${user.moderator ? `<a class="btn" href="reports.html"><span>${icon("shield")}Reports${user.reports ? ` (${user.reports})` : ""}</span></a>` : ""}
        <button class="btn" id="sign-out"><span>${icon("logout")}Sign out</span></button>
      </div>
    </details>` :
    `<a class="btn" href="account.html"><span>Sign in</span></a>
    <a class="btn btn-main" href="account.html?up"><span>Sign up</span></a>`}
  </div>
</header>`;

const pick = (row, then) => row.onclick = e => {
  const b = e.target.closest(".btn");
  if (!b) return;
  row.querySelector(".is-selected")?.classList.remove("is-selected");
  b.classList.add("is-selected");
  then?.(b);
};

// fake programs, delete later
const art = (w, h, body) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`);
const programs = [
  ["Space Dodge", "orbitkid", 1284, 96, 3, art(200, 200, '<path fill="#12122b" d="M0 0h200v200H0z"/><g fill="#fff"><circle cx="30" cy="40" r="2"/><circle cx="160" cy="30" r="3"/><circle cx="60" cy="120" r="2"/><circle cx="175" cy="110" r="2"/></g><circle cx="140" cy="70" r="22" fill="#b98a5a"/><circle cx="50" cy="75" r="13" fill="#8c8c99"/><path fill="#ff5d5d" d="M100 130l20 45H80z"/>')],
  ["Hills (wide, gets cropped)", "pixelfern", 128400, 1520, 12, art(400, 200, '<path fill="#9fd8ff" d="M0 0h400v200H0z"/><circle cx="200" cy="60" r="26" fill="#ffd84d"/><path fill="#5aa552" d="M0 200q100-120 200-40t200-30v70z"/>')],
  ["A really long program name that won't fit", "someone-with-a-long-username", 7, 0, 1, art(200, 200, '<path fill="#fff" d="M0 0h200v200H0z"/><g fill="none" stroke="#222" stroke-width="4"><circle cx="100" cy="100" r="70"/><circle cx="100" cy="100" r="45"/><circle cx="100" cy="100" r="20"/></g>')],
  ["No thumbnail yet", "newperson", 0, 0, 1, ""],
];
const short = new Intl.NumberFormat("en", { notation: "compact" });
const count = (icon, n, word) => `<span title="${n} ${word}"><svg role="img" aria-label="${word}"><use href="#${icon}"/></svg>${short.format(n)}</span>`;
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
const card = ([name, by, likes, forks, devs, img, id], state = "normal") => `<article class="card is-${state}" ${/disabled|loading/.test(state) ? "inert" : ""}>
  ${img ? `<img class="card-thumb" src="${img}" alt="">` : `<div class="card-thumb card-empty"><svg aria-hidden="true"><use href="#player-play"/></svg></div>`}
  <div class="card-info">
    <a class="card-name" href="${id ? "program.html?" + id : "run.html"}" title="${esc(name)}">${esc(name)}</a>
    <a class="card-by" href="${id ? "me" : "profile"}.html?${by}">${by}</a>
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

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const ago = date => {
  const s = (date - Date.now()) / 1000;
  const [unit, size] = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60]].find(([, n]) => -s >= n) ?? [];
  return `<time datetime="${date.toISOString()}" title="${date.toLocaleString()}">${unit ? relative.format(Math.ceil(s / size), unit) : "just now"}</time>`;
};

// more fake programs, delete later
const square = hue => art(24, 24, `<path fill="hsl(${hue} 60% 45%)" d="M0 0h24v24H0z"/><circle cx="12" cy="12" r="6" fill="#fff"/>`);
const mine = ["Space Dodge", "Hills", "Circles", "Snake but worse", "A really long program name that won't fit", "Untitled", "Clock", "Maze", "Paint", "Pong", "Fireworks", "Calculator", "Rain", "Tic tac toe"]
  .map((name, i) => [name, i === 5 ? "" : square(i * 47)]);

const sidebar = (user, programs, page) => `<div>
  <button class="btn btn-icon side-close" id="close" aria-label="Close menu">${icon("x")}</button>
  <nav id="pages" aria-label="Site">
    ${[["news", "News", "news.html"], ["world", "Community", "community.html"]].map(([image, name, to]) => {
      const here = name.toLowerCase() === page;
      return `<a class="btn${here ? " is-selected" : ""}" ${here ? 'aria-current="page"' : ""} href="${to}"><span>${icon(image)}${name}</span></a>`;
    }).join("")}
  </nav>
  <hr>
  ${!programs ? `<a class="btn btn-main" href="account.html?up"><span>Sign up</span></a>` : `
  <div class="side-row"><h2>Your programs</h2><a class="btn btn-icon" href="program.html?new" aria-label="New program">${icon("plus")}</a></div>
  ${programs.length > 10 ? `<div class="search">${icon("search")}<input type="search" id="find" placeholder="Find a program" aria-label="Find a program"></div>` : ""}
  <ul id="mine"></ul>
  <p class="quiet" id="none" hidden></p>
  <div class="side-row">
    <button class="btn" id="more"><span>Show more</span></button>
    ${programs.length ? `<a class="btn" href="${user.real ? "me" : "profile"}.html"><span>View all</span></a>` : ""}
  </div>`}
  <nav class="side-legal quiet" aria-label="Policies">
    ${[["terms", "Terms"], ["privacy", "Privacy"], ["guidelines", "Guidelines"], ["copyright", "Copyright"], ["parents", "Parents"]].map(([at, name]) => `<a href="legal.html#${at}">${name}</a>`).join("")}
    <a href="https://github.com/getlowarc/runthisthing">Source code</a>
  </nav>
</div>`;

const side = $("side");
const small = matchMedia("(max-width: 768px), (max-height: 479px)");
const sync = () => $("menu").ariaExpanded = small.matches ? side.matches(":modal") : side.open;

// who is what /api/me sends, or a fake: user, fresh or out
const show = (who, page) => {
  const fake = { name: "orbitkid", unread: 3 };
  const user = { user: { ...fake, programs: mine }, fresh: { ...fake, programs: [] }, out: null }[who] ?? (who.name ? { ...who, real: true, programs: who.programs.map(p => [p.name, p.img, p.id]) } : null);
  const programs = user?.programs;
  $("header").innerHTML = header(user);
  side.innerHTML = sidebar(user, programs, page);
  if ($("notes")) $("notes").ontoggle = async () => {
    if (!$("notes").open) return;
    const list = user.real ? await (await fetch("/api/notifications")).json() : [];
    $("notes-list").innerHTML = Array.isArray(list) && list.length ? list.map(note).join("") : `<p class="quiet">Nothing yet.</p>`;
    if (!user.unread) return;
    user.unread = 0;
    $("notes").querySelector(".badge")?.remove();
    $("notes").firstElementChild.ariaLabel = "Notifications";
    if (user.real) fetch("/api/notifications/seen", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
  };
  if ($("sign-out")) $("sign-out").onclick = async () => {
    if (user.real) await fetch("/api/auth/sign-out", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    location.href = "account.html";
  };

  $("menu").onclick = () => {
    if (small.matches) { side.close(); side.showModal(); }
    else side.open = !side.open;
    sync();
  };
  $("close").onclick = () => side.close();
  pick($("pages"), b => {
    side.querySelector("[aria-current]")?.removeAttribute("aria-current");
    b.ariaCurrent = "page";
  });
  sync();
  if (!programs) return;

  let max = 5;
  const list = () => {
    const find = $("find")?.value.trim().toLowerCase() ?? "";
    const found = programs.filter(([name]) => name.toLowerCase().includes(find));
    $("mine").innerHTML = found.slice(0, max).map(([name, img, id]) => `<li><a class="btn" href="${id ? "program.html?" + id : "run.html"}" title="${esc(name)}"><span>
      ${img ? `<img class="tiny-thumb" src="${img}" alt="">` : `<svg class="tiny-thumb" aria-hidden="true"><use href="#player-play"/></svg>`}<span class="cut">${esc(name)}</span></span></a></li>`).join("");
    $("more").hidden = found.length <= max;
    $("none").hidden = found.length > 0;
    $("none").textContent = programs.length ? "Nothing found." : "No programs yet.";
  };
  $("more").onclick = () => { max += 5; list(); };
  if ($("find")) $("find").oninput = () => { max = 5; list(); };
  list();
};

const note = n => {
  const who = `<b>${esc(n.name ?? "")}</b>`, on = n.program ? `<b>${esc(n.programName)}</b>` : "a post";
  const [did, to] = {
    follow: [`${who} followed you`, `me.html?${encodeURIComponent(n.name)}`],
    fork: [`${who} forked ${on}`, `program.html?${n.program}`],
    invite: [`${who} invited you to ${on}`, "news.html"],
    team: [`${who} invited you to the team <b>${esc(n.team ?? "")}</b>`, `team.html?${encodeURIComponent(n.team ?? "")}`],
    comment: [`${who} commented on ${n.program ? on : "your post"}`],
    reply: [`${who} replied on ${on}`],
    removed: [(n.removedKind === "suspended" ? `Moderators suspended your account${n.text ? ` until ${new Date(+n.text).toLocaleDateString(undefined, { dateStyle: "long" })}` : ""}` : n.removedKind === "name" ? "Moderators changed your name" : `Moderators removed your ${{ comment: "comment", post: "post", program: "program", person: "profile picture, banner and bio", team: "team", suggestion: "suggestion" }[n.removedKind]}`) + `${n.reason ? ` for <b>${esc(n.reason)}</b>` : ""}`, "legal.html#guidelines"],
  }[n.kind];
  const link = to ?? (n.program ? `program.html?${n.program}&discussion#comment-${n.comment}` : `news.html#comment-${n.comment}`);
  return `<a class="note${n.new ? " new" : ""}" href="${link}"><span>${did} <span class="quiet">${ago(new Date(n.at))}</span></span>${n.text && n.removedKind !== "suspended" ? `<span class="quiet cut">${esc(n.text)}</span>` : ""}</a>`;
};

const menus = ["you", "notes"];
addEventListener("click", e => menus.forEach(m => { if ($(m) && !$(m).contains(e.target)) $(m).open = false; }));
addEventListener("keydown", e => menus.forEach(m => { if (e.key === "Escape" && $(m)?.open) { $(m).open = false; $(m).firstElementChild.focus(); } }));

side.onclose = sync;
side.onclick = e => e.target === side && side.matches(":modal") && side.close();
small.onchange = () => { side.close(); side.open = !small.matches && !side.dataset.closed; sync(); };

const programTop = (selected, name, real) => {
  const tabs = [["Run", "player-play", "run.html"], ["Code", "code", "code.html"], ["Docs", "book", "docs.html"], ["Discussion", "message-circle", "discussion.html", 24], ["Forks", "git-fork", "forks.html", 18], ["Suggestions", "git-pull-request", "#"], ["Developers", "users", "developers.html", 5]]
    .filter(([tab]) => real ? real.tabs.includes(tab) : tab !== "Suggestions").map(([tab, image, to, n]) => [tab, image, real?.to(tab) ?? to, real ? real.counts[tab] : n]);
  const by = real?.by ?? "pixelfern";
  const share = `<button class="btn share"><span>${icon("share")}<span>Share</span></span></button>`;
  const forkCount = real ? real.counts.Forks || "" : 18;
  const send = `<span>${icon("git-pull-request")}Suggest changes</span>`;
  $("top").innerHTML = `
  <div class="program-top">
    <div class="program-name">
      <h1 id="name"></h1>
      <p class="quiet">by <a href="${real ? "me" : "profile"}.html?${by}">${by}</a></p>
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
