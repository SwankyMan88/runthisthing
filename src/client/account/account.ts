// Signing up, signing in, and getting back in when you forget your password
import { oldEnough } from "../../age.ts";

/** Calls the server. Gives back an error in words you can show people */
export async function api(path: string, body?: object, method = body ? "POST" : "GET") {
  try {
    const res = await fetch("/api" + path, { method, body: body && JSON.stringify(body), headers: body && { "Content-Type": "application/json" } });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { data, code: "", error: "" };
    const error = res.status === 429 ? "Too many tries. Wait a minute, then try again." : data.error ?? data.message ?? "Something broke on our end. Try again.";
    return { data, code: data.code as string, error: error as string };
  } catch {
    return { data: {} as any, code: "", error: "Can't reach the site. Check your internet." };
  }
}

const field = (label: string, input: string) => `<label>${label} <input ${input} required></label>`;
const email = field("Email", 'name="email" type="email" autocomplete="email"');
const newPassword = field("Password", 'name="password" type="password" autocomplete="new-password" minlength="8" maxlength="128"') + `<p class="quiet">At least 8 characters.</p>`;
const months = Array.from({ length: 12 }, (_, i) => new Date(2000, i).toLocaleString("en", { month: "long" }));

type Step = { title: string; inside: string; button?: string; links?: [string, () => void][]; send?: (get: (key: string) => string) => Promise<string | void> | string | void };

export function openAccount(box: HTMLElement, { here, done }: { here: string; done: string }) {
  let born = "";

  const show = ({ title, inside, button, links = [], send }: Step) => {
    box.innerHTML = `<form class="account"><h1 tabindex="-1">${title}</h1>${inside}<p class="account-error" role="alert"></p>
      ${button ? `<button class="btn btn-main can-load"><span>${button}</span></button>` : ""}
      ${links.map(([words]) => `<button type="button" class="link">${words}</button>`).join("")}</form>`;
    const form = box.querySelector("form")!, error = box.querySelector(".account-error")!, main = box.querySelector<HTMLButtonElement>(".btn-main");
    box.querySelectorAll<HTMLElement>(".link").forEach((b, i) => b.onclick = links[i]![1]);
    form.onsubmit = async e => {
      e.preventDefault();
      if (!main || main.classList.contains("is-loading")) return;
      error.textContent = "";
      main.classList.add("is-loading");
      const data = new FormData(form);
      const problem = await send?.(key => String(data.get(key) ?? ""));
      main.classList.remove("is-loading");
      if (problem) error.textContent = problem;
    };
    (form.querySelector<HTMLElement>("input, select") ?? box.querySelector("h1"))!.focus();
  };

  const signUp = () => document.cookie.includes("no-account=1") ? tooYoung() : show({
    title: "Sign up",
    inside: `<p>When were you born?</p><div class="account-row">
      <label>Month <select name="month" required><option value="">Month</option>${months.map((m, i) => `<option value="${`${i + 1}`.padStart(2, "0")}">${m}</option>`).join("")}</select></label>
      ${field("Year", 'name="year" inputmode="numeric" pattern="(19|20)[0-9]{2}" maxlength="4" title="4 numbers, like 2001" autocomplete="off"')}</div>
      <p class="quiet">We don't save this or show it to anyone.</p>`,
    button: "Next",
    links: [["I already have an account", signIn]],
    send(get) {
      born = `${get("year")}-${get("month")}`;
      if (oldEnough(born)) return signUpEmail();
      document.cookie = "no-account=1; path=/; max-age=86400; samesite=lax"; // so going back and changing it doesn't work
      tooYoung();
    },
  });

  const tooYoung = () => show({
    title: "You can't make an account right now",
    inside: "<p>You can still look around and run any program you want.</p>",
  });

  const signUpEmail = () => show({
    title: "Sign up",
    inside: email + newPassword + `<p class="quiet">Your email stays private.</p>`,
    button: "Sign up",
    links: [["I already have an account", signIn]],
    async send(get) {
      const to = get("email");
      const { error } = await api("/auth/sign-up/email", { name: "", email: to, password: get("password"), born, callbackURL: here + "?name" });
      if (error) return error;
      checkEmail(to);
    },
  });

  const checkEmail = (to: string) => {
    show({
      title: "Check your email",
      inside: `<p>We sent a link to <b></b>. Open it to finish signing up.</p><p class="quiet">Nothing there? Look in your spam folder.</p>`,
      button: "Send it again",
      links: [["Use a different email", signUp]],
      async send() {
        const { error } = await api("/auth/send-verification-email", { email: to, callbackURL: here + "?name" });
        return error || "Sent!";
      },
    });
    box.querySelector("b")!.textContent = to;
  };

  const signIn = () => show({
    title: "Sign in",
    inside: email + field("Password", 'name="password" type="password" autocomplete="current-password"'),
    button: "Sign in",
    links: [["I forgot my password", forgot], ["Make an account", signUp]],
    async send(get) {
      const { error, code } = await api("/auth/sign-in/email", { email: get("email"), password: get("password"), callbackURL: here + "?name" });
      if (code === "EMAIL_NOT_VERIFIED") return checkEmail(get("email"));
      return error || next();
    },
  });

  const forgot = () => show({
    title: "Reset your password",
    inside: email,
    button: "Send a link",
    links: [["Back to sign in", signIn]],
    async send(get) {
      const { error } = await api("/auth/request-password-reset", { email: get("email"), redirectTo: here + "?reset" });
      if (error) return error;
      show({ title: "Check your email", inside: "<p>If that email has an account, we sent it a link to pick a new password.</p>", links: [["Back to sign in", signIn]] });
    },
  });

  const reset = (token: string) => show({
    title: "Pick a new password",
    inside: newPassword + `<p class="quiet">This signs you out everywhere else.</p>`,
    button: "Save",
    async send(get) {
      const { error } = await api("/auth/reset-password", { token, newPassword: get("password") });
      if (error) return error;
      signIn();
      box.querySelector(".account-error")!.textContent = "Saved. Sign in with your new password.";
    },
  });

  const pickName = () => show({
    title: "Pick a name",
    inside: field("Name", 'name="name" minlength="2" maxlength="30" pattern="[A-Za-z0-9][A-Za-z0-9_\\-]*" title="Letters, numbers, - and _" autocomplete="off" autocapitalize="none" spellcheck="false"')
      + `<p class="quiet">Everyone can see this, so don't use your real name. You can change it later.</p>`,
    button: "Done",
    async send(get) {
      const { error } = await api("/me", { name: get("name") }, "PUT");
      return error || next();
    },
  });

  const oldLink = () => show({
    title: "That link doesn't work anymore",
    inside: "<p>It might be more than an hour old, or already used.</p>",
    links: [["Sign in to get a new one", signIn], ["I forgot my password", forgot]],
  });

  const next = async () => {
    const { data, error } = await api("/me");
    if (error) return error;
    if (data.name) location.href = done;
    else if (data.signedIn) pickName();
    else signIn();
  };

  const query = new URLSearchParams(location.search);
  const token = query.get("token");
  if (token) history.replaceState(null, "", here + "?reset"); // it's as good as a password, so don't leave it in the address
  if (query.has("error")) oldLink();
  else if (token) reset(token);
  else if (query.has("up")) signUp();
  else if (query.has("reset")) forgot();
  else void next();
}
