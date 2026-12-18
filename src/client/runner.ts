// The program window: play, stop, console and fullscreen. Used by the Run and Code screens
import { api } from "./account/account.ts";
import * as icons from "./icons.ts";
import { withSpy } from "./spy.ts";

export type Program = {
  name: string;
  html: string;
  size?: [number, number]; // canvas size from last time, so the window doesn't jump
  thumb?: string;
  names?: Map<string, string>;
};

const signs: Record<string, string> = { error: icons.circleX, warn: icons.warning, info: icons.info };

type Options = { pane?: boolean; onStop?: (picture: string) => void };

// programs can't send their own window to another site either. That part has to come from our page
const noFrames = document.createElement("meta");
noFrames.httpEquiv = "Content-Security-Policy";
noFrames.content = "frame-src about:";
document.head.append(noFrames);

/** Asks moderators to let programs load from a site */
function requestButton(url: string) {
  const b = document.createElement("button");
  b.className = "btn btn-second can-load";
  b.innerHTML = "<span>Request</span>";
  b.onclick = async () => {
    b.classList.add("is-loading");
    const { error } = await api("/sites", { url });
    b.classList.remove("is-loading");
    b.disabled = !error;
    b.firstElementChild!.textContent = error || "Requested";
  };
  return b;
}

export function createRunner(root: HTMLElement, { pane = false, onStop }: Options = {}) {
  root.className = "runner" + (pane ? " is-pane" : "");
  root.ariaLabel = "Program window";
  root.innerHTML = `
    <div class="stage">
      <div class="screen">
        <div class="cover"><img alt="" hidden><button class="btn btn-main" aria-label="Run">${icons.play}</button></div>
      </div>
    </div>
    <div class="run-bar">
      <button class="btn" aria-label="Stop" disabled><span>${icons.stop}<span class="word">Stop</span></span></button>
      <button class="btn" aria-label="Restart" disabled><span>${icons.restart}<span class="word">Restart</span></span></button>
      <span class="gap"></span>
      <button class="btn" title="Console" aria-expanded="false"><span>${icons.terminal}<span class="word">Console</span><span class="badge is-bad" hidden></span></span></button>
      <button class="btn btn-icon" aria-label="Fullscreen" title="Fullscreen">${icons.maximize}</button>
    </div>
    <div class="console" hidden>
      <div class="console-top"><span>Console</span><button class="btn"><span>Clear</span></button></div>
      <div class="console-lines" role="log" tabindex="0" aria-label="Console messages"></div>
    </div>`;

  const get = <T extends HTMLElement>(css: string) => root.querySelector<T>(css)!;
  const stage = get(".stage"), screen = get(".screen"), cover = get(".cover"), badge = get(".badge");
  const panel = get(".console"), lines = get(".console-lines"), thumb = get<HTMLImageElement>("img");
  const play = get<HTMLButtonElement>(".cover .btn"), clearButton = get(".console-top .btn");
  type B = HTMLButtonElement;
  const [stopButton, restartButton, consoleButton, fullButton] = [...root.querySelectorAll<B>(".run-bar .btn")] as [B, B, B, B];

  let program: Program = { name: "", html: "" };
  let frame: HTMLIFrameElement | undefined;
  let next: HTMLIFrameElement | undefined; // starting up, swapped in once it's ready
  let errors = 0;

  const setErrors = (n: number) => {
    errors = n;
    badge.hidden = !n;
    badge.textContent = n > 99 ? "99+" : `${n}`;
    badge.ariaLabel = `${n} errors`;
  };
  const sites = new Set<string | undefined>(); // ones with a Request button
  const clear = () => { lines.replaceChildren(); sites.clear(); setErrors(0); };

  // phones and tablets shrink a canvas so all of it fits, and so does the Code screen. The Run screen scrolls on computers
  const touch = matchMedia("(max-width: 640px), (max-height: 479px), (pointer: coarse)");
  const sideways = matchMedia("(max-height: 479px)");
  const fit = () => {
    const on = frame && cover.hidden;
    const w = on ? parseFloat(frame!.style.width) : program.size?.[0];
    const h = on ? frame!.offsetHeight : program.size?.[1];
    const inStage = pane || document.fullscreenElement === root;
    const wide = inStage ? stage.clientWidth : root.parentElement!.clientWidth - 2;
    const room = inStage ? stage.clientHeight : parseFloat(getComputedStyle(stage).maxHeight);
    const scale = w && h && (pane || touch.matches) ? Math.min(1, wide / w, room / h) : 1;
    screen.style.cssText = w && h ? `width: ${w * scale}px; height: ${h * scale}px` : "";
    if (frame) frame.style.scale = `${scale}`;
  };

  let gotPicture: ((url: string) => void) | undefined;
  let asking: Promise<string> | undefined;
  /** What the program looks like right now, or when it stopped */
  const picture = () => {
    if (!frame) return Promise.resolve(program.thumb ?? "");
    return asking ??= new Promise<string>(done => {
      gotPicture = done;
      frame!.contentWindow!.postMessage({ type: "picture" }, "*");
      setTimeout(done, 800, ""); // it might be stuck in a loop
    }).finally(() => asking = undefined);
  };
  const showThumb = () => {
    thumb.hidden = !program.thumb;
    if (program.thumb) thumb.src = program.thumb;
  };

  const stop = () => {
    frame?.remove();
    next?.remove();
    frame = next = undefined;
    cover.hidden = false;
    stopButton.disabled = restartButton.disabled = true;
    fit();
  };

  const run = (focus = true) => {
    clear();
    next?.remove();
    next = document.createElement("iframe");
    next.className = "is-next";
    next.setAttribute("sandbox", "allow-scripts");
    next.title = program.name;
    next.srcdoc = withSpy(program.html);
    if (focus) next.onload = e => (e.target as HTMLIFrameElement).focus();
    screen.append(next);
    stopButton.disabled = restartButton.disabled = false;
    if (sideways.matches && !pane) root.scrollIntoView({ block: "start" });
  };

  // no size means it's a normal page, so it fills the room. So does a canvas that's already exactly that big
  const resize = (w: unknown, h: unknown) => {
    if (next) {
      frame?.remove();
      frame = next;
      next = undefined;
      frame.className = "";
    }
    if (!frame) return;
    const was = { width: frame.offsetWidth, height: frame.offsetHeight };
    for (const [side, n] of [["width", w], ["height", h]] as const) {
      if (typeof n !== "number" || !(n >= 0)) frame.style[side] = "";
      else if (frame.style[side] || n !== was[side]) frame.style[side] = Math.min(n, 10000) + "px";
    }
    program.size = frame.style.width ? [frame.offsetWidth, frame.offsetHeight] : undefined;
    cover.hidden = true;
    fit();
  };

  const onMessage = (e: MessageEvent) => {
    const { type, text, file, line, w, h, url } = e.data ?? {};
    if (type === "picture" && e.source && e.source === frame?.contentWindow) return gotPicture?.(/^data:image\/jpeg;base64,[\w+/]+=*$/.test(url) ? url : "");
    if (!e.source || e.source !== (next ?? frame)?.contentWindow) return;
    if (type === "size") return resize(w, h);
    if (!["log", "info", "warn", "error", "blocked"].includes(type)) return;
    const atEnd = lines.scrollHeight - lines.scrollTop - lines.clientHeight < 10;
    const p = document.createElement("p");
    const blocked = type === "blocked", kind = blocked ? "error" : type;
    p.className = `is-${kind}`;
    p.innerHTML = signs[kind] ?? "";
    const where = line ? ` (${[program.names?.get(file), `line ${+line}`].filter(Boolean).join(", ")})` : "";
    p.append((blocked ? "Programs can't load from " : "") + String(text).slice(0, 5000) + where);
    const site = URL.parse(String(text))?.hostname;
    if (blocked && !sites.has(site)) p.append(requestButton(String(text)));
    if (blocked) sites.add(site);
    lines.append(p);
    if (lines.children.length > 200) lines.firstChild!.remove();
    if (atEnd) lines.scrollTop = lines.scrollHeight;
    if (kind === "error") setErrors(errors + 1);
  };

  // saves room for the scrollbar so a tall canvas doesn't also scroll sideways
  const watch = new ResizeObserver(() => {
    if (pane) fit();
    else stage.classList.toggle("is-tall", screen.offsetHeight > stage.offsetHeight);
  });
  watch.observe(stage);
  if (!pane) watch.observe(screen);

  play.onclick = restartButton.onclick = () => run();
  stopButton.onclick = async () => {
    const was = frame;
    if (!next && was) {
      stopButton.disabled = true;
      const url = await picture();
      if (next || frame !== was) return;
      if (url) {
        program.thumb = url;
        showThumb();
        onStop?.(url);
      }
    }
    stop();
    play.focus();
  };
  clearButton.onclick = clear;
  consoleButton.onclick = () => {
    panel.hidden = !panel.hidden;
    consoleButton.ariaExpanded = `${!panel.hidden}`;
    lines.scrollTop = lines.scrollHeight;
    fit();
  };
  fullButton.hidden = !document.fullscreenEnabled;
  fullButton.onclick = () => document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen();
  addEventListener("message", onMessage);
  addEventListener("resize", fit);
  document.addEventListener("fullscreenchange", fit);

  return {
    run,
    stop,
    picture,
    /** Swaps in new code. A running program keeps going until you call run */
    load(p: Program) {
      program = { ...p, size: p.size ?? (p.name === program.name ? program.size : undefined) };
      showThumb();
      fit();
    },
    get running() { return !!(frame || next); },
    destroy() {
      stop();
      watch.disconnect();
      removeEventListener("message", onMessage);
      removeEventListener("resize", fit);
      document.removeEventListener("fullscreenchange", fit);
      root.replaceChildren();
    },
  };
}
