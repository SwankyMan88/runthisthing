// The News page: posts and activity, mostly from people you follow
import { useEffect, useReducer, useRef, useState, type MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import { ago } from "../ago.ts";
import { Avatar, Card, Picture, type Program } from "../Card.tsx";
import { CommentBox } from "../comments/CommentBox.tsx";
import { Discussion, type Comment } from "../comments/Discussion.tsx";
import { Ask, Text, Votes } from "../comments/parts.tsx";
import { Icon } from "../editor/Icon.tsx";
import * as icons from "../icons.ts";
import { Menu, type Item as MenuItem } from "../Menu.tsx";
import { best, followItems, profileOf, status, strangers, type Bond } from "../people/bond.ts";
import { feed, type Item } from "./feed.ts";

export type Post = Item & {
  id: string;
  text: string;
  program?: Program;
  comments: Comment[];
  edited?: Date;
  muted?: boolean; // no notifications from this post
  hidden?: "hid" | "reported";
  answer?: (yes: boolean) => Promise<string>; // an invite. Gives back what went wrong, if anything did
};
type Props = { user?: string; bonds: Record<string, Bond>; programs: Program[]; start: Post[] };

const step = 15;

// TODO: like Discussion, everything here only changes this page until the server is in
export function News({ user, bonds: old, programs, start }: Props) {
  const following = Object.keys(old).filter(n => old[n]!.you);
  // only sorted once, so posts don't jump around when you follow someone
  const [all, setAll] = useState(() => feed(start, following, user, following.filter(n => best(old[n]!))));
  const [bonds, setBonds] = useState(old);
  const [max, setMax] = useState(step);
  const [picked, setPicked] = useState("");
  const [asking, setAsking] = useState<{ what: "delete" | "report"; post: Post }>();
  const [hash, setHash] = useState(location.hash);
  const [, tick] = useReducer((n: number) => n + 1, 0);
  const program = programs.find(p => p.url === picked);

  useEffect(() => {
    const timer = setInterval(tick, 60000);
    const look = () => setHash(location.hash);
    addEventListener("hashchange", look);
    return () => { clearInterval(timer); removeEventListener("hashchange", look); };
  }, []);

  useEffect(() => {
    const at = all.findIndex(p => isAt(p, hash));
    if (at >= max) setMax(at + 1);
  }, [hash]);

  const change = (id: string, to: Partial<Post>) => setAll(old => old.map(p => p.id === id ? { ...p, ...to } : p));
  const send = (text: string) => {
    setAll(old => [{ id: crypto.randomUUID(), by: user!, at: new Date(), text, program, up: 0, down: 0, comments: [] }, ...old]);
    setPicked("");
  };

  return (
    <div className="discussion">
      {user ? (
        <CommentBox
          label="Write a post" button="Post" onSend={send} above={program && <Card {...program} kind="post-card" />}
          tools={programs.length > 0 && (
            <select className={"btn" + (program ? " is-selected" : "")} aria-label="Add a program" value={picked} onChange={e => setPicked(e.target.value)}>
              <option value="">{program ? "No program" : "Add a program"}</option>
              {programs.map(p => <option key={p.url} value={p.url}>{p.name}</option>)}
            </select>
          )}
        />
      ) : <p><a href="#signin">Sign in</a> or <a href="#signup">sign up</a> to post.</p>}
      {!all.length && <p className="quiet">No posts yet.</p>}

      {all.slice(0, max).map(p => p.did
        ? <Activity key={p.id} {...p} gone={() => setAll(old => old.filter(o => o.id !== p.id))} />
        : <One key={p.id} post={p} hash={hash} user={user} bond={bonds[p.by] ?? strangers} change={to => change(p.id, to)} setBond={b => setBonds(all => ({ ...all, [p.by]: b }))} ask={what => setAsking({ what, post: p })} />)}
      {all.length > max && <button className="btn btn-second show-more" onClick={() => setMax(max + step)}><span>Show more</span></button>}

      {asking && (
        <Ask
          what={asking.what} thing="post" by={asking.post.by} onClose={() => setAsking(undefined)}
          onDelete={() => setAll(old => old.filter(p => p.id !== asking.post.id))} onReport={() => change(asking.post.id, { hidden: "reported" })}
        />
      )}
    </div>
  );
}

// is this link to the post, or to a comment on it?
const isAt = (p: Post, hash: string) => hash === "#post-" + p.id || p.comments.some(c => hash === "#comment-" + c.id);

const When = ({ at }: { at: Date }) => <time dateTime={at.toISOString()} title={at.toLocaleString()}>{ago(at)}</time>;

const Activity = ({ by, did, program, where, text, at, answer, gone }: Post & { gone: () => void }) => (
  <div className="comment activity">
    <Avatar name={by} />
    <div className="comment-body">
      <a href={profileOf(by)}>{by}</a> {did} {where && <a className="where" href={where.url}>{where.name}</a>}{program && <a href={program.url}><Picture img={program.img} kind="tiny-thumb" />{program.name}</a>} <span className="quiet"><When at={at} /></span>
      {text && <Text text={text} />}
      {answer && <Answer answer={answer} gone={gone} />}
    </div>
  </div>
);

function Answer({ answer, gone }: { answer: NonNullable<Post["answer"]>; gone: () => void }) {
  const [busy, setBusy] = useState<boolean>();
  const [said, setSaid] = useState("");
  const send = async (yes: boolean) => {
    setBusy(yes);
    const error = await answer(yes);
    if (error || yes) setSaid(error || "Joined");
    else gone();
  };
  if (said) return <p className="quiet" role="status">{said}</p>;
  const loading = (yes: boolean) => busy === yes ? " is-loading" : "";
  return (
    <div className="program-do">
      <button className={"btn btn-main can-load" + loading(true)} disabled={busy !== undefined} onClick={() => send(true)}><span>Join</span></button>
      <button className={"btn btn-second can-load" + loading(false)} disabled={busy !== undefined} onClick={() => send(false)}><span>Decline</span></button>
    </div>
  );
}

type OneProps = {
  post: Post;
  hash: string;
  user?: string;
  bond: Bond;
  change: (to: Partial<Post>) => void;
  setBond: (b: Bond) => void;
  ask: (what: "delete" | "report") => void;
};

function One({ post: p, hash, user, bond, change, setBond, ask }: OneProps) {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(p.comments.filter(c => !c.deleted).length);
  const [editing, setEditing] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number }>();
  const opened = useRef(open); // comments load the first time, then stay so nothing you wrote is lost
  opened.current ||= open;
  const box = useRef<HTMLElement>(null);
  const target = hash === "#post-" + p.id;
  const mine = p.by === user;

  useEffect(() => {
    if (target) box.current?.scrollIntoView({ block: "center" });
    else if (isAt(p, hash)) setOpen(true); // Discussion scrolls to the comment itself
  }, [hash]);

  if (p.hidden) return (
    <article className="comment">
      <p className="quiet">{p.hidden === "hid" ? "You hid this post." : "You reported this post."} <button className="link" onClick={() => change({ hidden: undefined })}>Show it</button></p>
    </article>
  );

  const toggle = () => {
    setOpen(!open);
    if (!open || !isAt(p, hash)) return;
    history.replaceState(null, "", location.pathname + location.search); // so the same link works again
    dispatchEvent(new HashChangeEvent("hashchange"));
  };
  const showMenu = (e: MouseEvent) => {
    const at = e.currentTarget.getBoundingClientRect();
    setMenu({ x: at.right - 170, y: at.bottom + 4 });
  };
  const items: MenuItem[] = [["Copy link", () => navigator.clipboard.writeText(location.href.split("#")[0] + "#post-" + p.id)]];
  if (user) {
    if (!mine && p.from !== "site") items.push(...followItems(bond, setBond));
    items.push([p.muted ? "Unmute post" : "Mute post", () => change({ muted: !p.muted })]);
    if (mine) items.push(["Edit", () => setEditing(true)], ["Delete", () => ask("delete")]);
    else items.push(["Hide", () => change({ hidden: "hid" })]);
  }
  if (!mine && p.from !== "site") items.push(["Report", () => ask("report")]);

  const known = p.from || mine || !user ? "" : status(bond);
  return (
    <article ref={box} className={"comment" + (target ? " is-target" : "")} aria-label={"Post by " + p.by}>
      <Avatar name={p.by} />
      <div className="comment-body">
        <div className="comment-top">
          <a className="cut" href={profileOf(p.by)}>{p.by}</a>
          {p.from && <span className="badge">{p.from === "site" ? "Official" : "Team"}</span>}
          <span className="quiet">
            <When at={p.at} />
            {p.edited && <span title={p.edited.toLocaleString()}> (edited)</span>}
            {known && " · " + known}
            {p.muted && " · Muted"}
          </span>
          <button className="btn btn-icon" aria-label={"Options for this post by " + p.by} aria-haspopup="menu" onClick={showMenu}><Icon svg={icons.dots} /></button>
        </div>
        {p.program && <Card {...p.program} kind="post-card" />}
        {editing
          ? <CommentBox label="Edit your post" button="Save" start={p.text} onCancel={() => setEditing(false)} onSend={text => { if (text !== p.text) change({ text, edited: new Date() }); setEditing(false); }} />
          : <Text text={p.text} />}
        <div className="comment-do">
          <Votes on={p} off={!user || mine} onVote={vote => change({ vote })} />
          <button className="btn" aria-expanded={open} onClick={toggle}>
            <span><Icon svg={icons.comment} />{count ? `${count} ${count === 1 ? "comment" : "comments"}` : "Comment"}</span>
          </button>
        </div>
        {opened.current && (
          <div className="thread" hidden={!open}>
            <Discussion user={user} owner={p.by} ownerIs="Author" developers={[]} start={p.comments} onCount={setCount} />
          </div>
        )}
      </div>
      {menu && <Menu {...menu} items={items} onClose={() => setMenu(undefined)} />}
    </article>
  );
}

export const openNews = (box: HTMLElement, props: Props) => {
  const root = createRoot(box);
  root.render(<News {...props} />);
  return root;
};
