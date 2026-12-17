// The News page: posts and activity, mostly from people you follow
import { useEffect, useReducer, useRef, useState, type MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import { ago } from "../ago.ts";
import { CommentBox } from "../comments/CommentBox.tsx";
import { Discussion, type Comment } from "../comments/Discussion.tsx";
import { Ask, Text, Votes } from "../comments/parts.tsx";
import { Icon } from "../editor/Icon.tsx";
import * as icons from "../icons.ts";
import { Menu, type Item as MenuItem } from "../Menu.tsx";
import { feed, type Item } from "./feed.ts";

export type Program = { name: string; by: string; img: string; url: string };
export type Post = Item & {
  id: string;
  text: string;
  program?: Program;
  comments: Comment[];
  edited?: Date;
  muted?: boolean; // no notifications from this post
  hidden?: "hid" | "reported";
};
type People = { following: string[]; followers: string[] };
type Props = { user?: string; people: People; programs: Program[]; start: Post[] };

const step = 15;

// TODO: like Discussion, everything here only changes this page until the server is in
export function News({ user, people, programs, start }: Props) {
  // only sorted once, so posts don't jump around when you follow someone
  const [all, setAll] = useState(() => feed(start, people.following, user));
  const [following, setFollowing] = useState(people.following);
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
  const follow = (name: string) => setFollowing(old => old.includes(name) ? old.filter(n => n !== name) : [...old, name]);
  const send = (text: string) => {
    setAll(old => [{ id: crypto.randomUUID(), by: user!, at: new Date(), text, program, up: 0, down: 0, comments: [] }, ...old]);
    setPicked("");
  };

  return (
    <div className="discussion">
      {user ? (
        <CommentBox
          label="Write a post" button="Post" onSend={send} above={program && <Thumb {...program} />}
          tools={programs.length > 0 && (
            <select className={"btn" + (program ? " is-selected" : "")} aria-label="Add a program" value={picked} onChange={e => setPicked(e.target.value)}>
              <option value="">{program ? "No program" : "Add a program"}</option>
              {programs.map(p => <option key={p.url} value={p.url}>{p.name}</option>)}
            </select>
          )}
        />
      ) : <p><a href="#signin">Sign in</a> or <a href="#signup">sign up</a> to post and follow people.</p>}
      {user && !people.following.length && all.length > 0 && <p className="quiet">Follow people to see their stuff here. Until then, this is what's popular.</p>}
      {!all.length && <p className="quiet">No posts yet.</p>}

      {all.slice(0, max).map(p => p.did
        ? <Activity key={p.id} {...p} />
        : <One key={p.id} post={p} hash={hash} user={user} follows={following.includes(p.by)} followsYou={people.followers.includes(p.by)} change={to => change(p.id, to)} follow={() => follow(p.by)} ask={what => setAsking({ what, post: p })} />)}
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

const Picture = ({ img, kind }: { img: string; kind: string }) => img
  ? <img className={kind} src={img} alt="" loading="lazy" />
  : <span className={kind + " card-empty"}><Icon svg={icons.play} /></span>;

const Thumb = ({ name, by, img, url }: Program) => (
  <div className="card post-card">
    <Picture img={img} kind="card-thumb" />
    <div className="card-info">
      <a className="card-name" href={url} title={name}>{name}</a>
      <a className="card-by" href="#creator">{by}</a>
    </div>
  </div>
);

const When = ({ at }: { at: Date }) => <time dateTime={at.toISOString()} title={at.toLocaleString()}>{ago(at)}</time>;

const Activity = ({ by, did, program, where, text, at }: Post) => (
  <div className="comment activity">
    <span className="avatar" aria-hidden="true">{by[0]!.toUpperCase()}</span>
    <div className="comment-body">
      <a href="#creator">{by}</a> {did} {where && <a className="where" href={where.url}>{where.name}</a>}{program && <a href={program.url}><Picture img={program.img} kind="tiny-thumb" />{program.name}</a>} <span className="quiet"><When at={at} /></span>
      {text && <Text text={text} />}
    </div>
  </div>
);

type OneProps = {
  post: Post;
  hash: string;
  user?: string;
  follows: boolean;
  followsYou: boolean;
  change: (to: Partial<Post>) => void;
  follow: () => void;
  ask: (what: "delete" | "report") => void;
};

function One({ post: p, hash, user, follows, followsYou, change, follow, ask }: OneProps) {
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
    if (!mine && p.from !== "site") items.push([follows ? "Unfollow" : followsYou ? "Follow back" : "Follow", follow]);
    items.push([p.muted ? "Unmute post" : "Mute post", () => change({ muted: !p.muted })]);
    if (mine) items.push(["Edit", () => setEditing(true)], ["Delete", () => ask("delete")]);
    else items.push(["Hide", () => change({ hidden: "hid" })]);
  }
  if (!mine && p.from !== "site") items.push(["Report", () => ask("report")]);

  const status = p.from || mine || !user ? "" : follows && followsYou ? "Friends" : followsYou ? "Follows you" : "";
  return (
    <article ref={box} className={"comment" + (target ? " is-target" : "")} aria-label={"Post by " + p.by}>
      <span className="avatar" aria-hidden="true">{p.by[0]!.toUpperCase()}</span>
      <div className="comment-body">
        <div className="comment-top">
          <a className="cut" href="#creator">{p.by}</a>
          {p.from && <span className="badge">{p.from === "site" ? "Official" : "Team"}</span>}
          <span className="quiet">
            <When at={p.at} />
            {p.edited && <span title={p.edited.toLocaleString()}> (edited)</span>}
            {status && " · " + status}
            {p.muted && " · Muted"}
          </span>
          <button className="btn btn-icon" aria-label={"Options for this post by " + p.by} aria-haspopup="menu" onClick={showMenu}><Icon svg={icons.dots} /></button>
        </div>
        {p.program && <Thumb {...p.program} />}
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
