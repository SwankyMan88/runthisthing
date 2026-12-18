import { api } from "./account/account.ts";
import { $, leave, show } from "./page.ts";
import { profileOf } from "./people/bond.ts";

// from the email about changing your username
const token = new URLSearchParams(location.search).get("username");
let problem = "";
if (token) {
  history.replaceState(null, "", location.pathname); // it's as good as a password, so don't leave it in the address
  const { data, error } = await api("/username/confirm", { token });
  if (!error) await leave(profileOf(data.name));
  problem = error;
}

const [{ data: me }, { data: session }] = await Promise.all([api("/me"), api("/auth/get-session")]);
if (!session?.user) await leave(token ? "/account?error" : "/account?next=/settings");
show(me.name ? me : { ...me, name: session.user.email, programs: [] });
$("now").textContent = session.user.email;
$("username").hidden = !me.name;
$("username-now").textContent = "@" + me.name;
$("username").querySelector("[role=alert]").textContent = problem;

// each form shows its own error, or done words where the button was
type Get = (key: string) => string;
const form = (id: string, send: (get: Get) => Promise<{ error?: string; done?: string } | undefined>) => $(id).onsubmit = async (e: SubmitEvent) => {
  e.preventDefault();
  const b = $(id).querySelector(".btn"), said = $(id).querySelector("[role=alert]");
  if (b.classList.contains("is-loading")) return;
  said.textContent = "";
  b.classList.add("is-loading");
  const get = new FormData($(id));
  let { error, done } = await send(key => String(get.get(key) ?? "")) ?? {};
  if (error === "Invalid password") error = "That password isn't right.";
  b.classList.remove("is-loading");
  said.textContent = error ?? "";
  if (done) { said.textContent = done; $(id).reset(); }
};

form("username", async get => {
  const { error } = await api("/username", { name: get("name") });
  return error ? { error } : { done: `Check ${session.user.email} to okay it.` };
});
form("email", async get => {
  const { error } = await api("/auth/change-email", { newEmail: get("email"), callbackURL: location.pathname });
  return error ? { error } : { done: `Check ${session.user.email} to okay it.` };
});
form("password", async get => {
  const { error } = await api("/auth/change-password", { currentPassword: get("now"), newPassword: get("new"), revokeOtherSessions: true });
  return error ? { error } : { done: "Changed." };
});
form("others", async () => {
  const { error } = await api("/auth/revoke-other-sessions", {});
  return error ? { error } : { done: "Done." };
});
form("delete", async get => {
  $("sure").returnValue = "";
  $("sure").showModal();
  if (!await new Promise<boolean>(done => $("sure").onclose = () => done($("sure").returnValue === "yes"))) return;
  const { error } = await api("/auth/delete-user", { password: get("password"), callbackURL: "/" });
  if (error) return { error };
  location.href = "/account";
});
