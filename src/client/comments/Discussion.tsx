// The Discussion screen: comments, and one level of replies under each
import { useEffect, useReducer, useRef, useState, type MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import { ago } from "../ago.ts";
import { Icon } from "../editor/Icon.tsx";
import * as icons from "../icons.ts";
import { Menu, type Item } from "../Menu.tsx";
import { profileOf } from "../people/bond.ts";
import { CommentBox } from "./CommentBox.tsx";
import { Ask, Text, Votes } from "./parts.tsx";
import { score, type Scored } from "./score.ts";

export type Comment = Scored & {
  id: string;
  parent?: string;
  by: string;
  at: Date;
  text: string;
  edited?: Date;
  pinned?: boolean;
  locked?: boolean; // only developers can reply, everyone can still read
  muted?: boolean; // you turned off notifications for this thread
  deleted?: boolean;
  reported?: boolean;
};
type Props = { user?: string; owner: string; developers: string[]; start: Comment[]; ownerIs?: string; onCount?: (n: number) => void };

// TODO: everything here only changes this page, and muting does nothing yet. It needs the server, and a Durable Object so new comments show up live
export function Discussion({ user, owner, developers, start, ownerIs = "Owner", onCount }: Props) {
  const [all, setAll] = useState(start);
  const [sort, setSort] = useState<"Recent" | "Top">("Recent");
  const [target, setTarget] = useState("");
  const [asking, setAsking] = useState<{ what: "delete" | "report"; comment: Comment }>();
  const [, tick] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    const timer = setInterval(tick, 60000); // keeps "2 minutes ago" right
    const look = () => setTarget(location.hash.startsWith("#comment-") ? location.hash.slice(9) : "");
    look();
    addEventListener("hashchange", look);
    return () => { clearInterval(timer); removeEventListener("hashchange", look); };
  }, []);

  useEffect(() => onCount?.(all.filter(c => !c.deleted).length), [all]);

  const change = (id: string, to: Partial<Comment>) => setAll(old => old.map(c => c.id === id ? { ...c, ...to } : c));
  const post = (text: string, parent?: string) => {
    setAll(old => [...old, { id: crypto.randomUUID(), parent, by: user!, at: new Date(), text, up: 0, down: 0 }]);
    if (!parent) setSort("Recent");
  };
  const repliesTo = (id: string) => all.filter(c => c.parent === id).sort((a, b) => +a.at - +b.at);
  const remove = (c: Comment) => {
    // a comment with replies leaves a gap, so the thread still makes sense
    if (repliesTo(c.id).length) change(c.id, { deleted: true, text: "", pinned: false });
    else setAll(old => old.filter(x => x.id !== c.id));
  };

  const top = all.filter(c => !c.parent).sort((a, b) =>
    +!!b.pinned - +!!a.pinned || (sort === "Top" ? score(b) - score(a) : 0) || +b.at - +a.at);
  const shared = { user, owner, ownerIs, developers, target, post, change, ask: setAsking };

  const sorts = top.length > 1 && (
    <div className="tabs">
      {(["Recent", "Top"] as const).map(s => (
        <button key={s} type="button" className={"btn" + (s === sort ? " is-selected" : "")} aria-pressed={s === sort} onClick={() => setSort(s)}><span>{s}</span></button>
      ))}
    </div>
  );

  return (
    <div className="discussion">
      {user
        ? <CommentBox label="Write a comment" button="Comment" side={sorts} onSend={text => post(text)} />
        : <div className="box-row"><p><a href="#signin">Sign in</a> or <a href="#signup">sign up</a> to comment.</p>{sorts}</div>}

      {!top.length && <p className="quiet">No comments yet.</p>}
      {top.map(c => <One key={c.id} comment={c} replies={repliesTo(c.id)} {...shared} />)}

      {asking && (
        <Ask
          what={asking.what} thing="comment" by={asking.comment.by} onClose={() => setAsking(undefined)}
          onDelete={() => remove(asking.comment)} onReport={() => change(asking.comment.id, { reported: true })}
        />
      )}
    </div>
  );
}

type OneProps = {
  comment: Comment;
  replies?: Comment[];
  user?: string;
  owner: string;
  ownerIs: string;
  developers: string[];
  target: string;
  post: (text: string, parent?: string) => void;
  change: (id: string, to: Partial<Comment>) => void;
  ask: (what: { what: "delete" | "report"; comment: Comment }) => void;
  thread?: Comment; // the comment a reply is under
  onReply?: () => void; // replies hand this up, so threads stay one level deep
};

function One({ comment: c, thread = c, replies = [], onReply, ...shared }: OneProps) {
  const { user, owner, ownerIs, developers, target, post, change, ask } = shared;
  const [open, setOpen] = useState(false);
  const [replyTo, setReplyTo] = useState<string>();
  const [editing, setEditing] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number }>();
  const box = useRef<HTMLElement>(null);
  const mine = c.by === user;
  const develops = !!user && developers.includes(user);
  const canReply = thread.locked ? develops : !!user;

  useEffect(() => {
    if (replies.some(r => r.id === target)) setOpen(true);
    if (c.id === target) box.current!.scrollIntoView({ block: "center" });
  }, [target]);

  const reply = onReply ?? (() => setReplyTo(""));
  const showMenu = (e: MouseEvent) => {
    const at = e.currentTarget.getBoundingClientRect();
    setMenu({ x: at.right - 170, y: at.bottom + 4 });
  };
  const items: Item[] = [
    ["Copy link", () => navigator.clipboard.writeText(location.href.split("#")[0] + "#comment-" + c.id)],
    ...(user ? [[thread.muted ? "Unmute thread" : "Mute thread", () => change(thread.id, { muted: !thread.muted })]] satisfies Item[] : []),
    ...(develops && !c.parent ? [[c.locked ? "Let everyone reply" : "Developers only", () => change(c.id, { locked: !c.locked })]] satisfies Item[] : []),
    ...(user === owner && !c.parent ? [[c.pinned ? "Unpin" : "Pin", () => change(c.id, { pinned: !c.pinned })]] satisfies Item[] : []),
    ...(mine
      ? [["Edit", () => setEditing(true)], ["Delete", () => ask({ what: "delete", comment: c })]] satisfies Item[]
      : [["Report", () => ask({ what: "report", comment: c })]] satisfies Item[]),
  ];

  const hidden = c.deleted ? "This comment was deleted." : c.reported ? "You reported this comment." : "";
  return (
    <article ref={box} className={"comment" + (c.id === target ? " is-target" : "")} id={"comment-" + c.id} aria-label={hidden || "Comment by " + c.by}>
      <span className="avatar" aria-hidden="true">{hidden ? "" : c.by[0]!.toUpperCase()}</span>
      <div className="comment-body">
        {hidden ? (
          <p className="quiet">{hidden} {c.reported && <button className="link" onClick={() => change(c.id, { reported: false })}>Show it</button>}</p>
        ) : <>
          <div className="comment-top">
            <a className="cut" href={profileOf(c.by)}>{c.by}</a>
            {c.by === owner && <span className="badge">{ownerIs}</span>}
            <span className="quiet">
              <time dateTime={c.at.toISOString()} title={c.at.toLocaleString()}>{ago(c.at)}</time>
              {c.edited && <span title={c.edited.toLocaleString()}> (edited)</span>}
              {c.pinned && " · Pinned"}
              {c.locked && " · Developers only"}
              {c.muted && " · Muted"}
            </span>
            <button className="btn btn-icon" aria-label={"Options for this comment by " + c.by} aria-haspopup="menu" onClick={showMenu}><Icon svg={icons.dots} /></button>
          </div>
          {editing
            ? <CommentBox label="Edit your comment" button="Save" start={c.text} onCancel={() => setEditing(false)} onSend={text => { if (text !== c.text) change(c.id, { text, edited: new Date() }); setEditing(false); }} />
            : <Text text={c.text} />}
        </>}

        <div className="comment-do">
          {!hidden && <Votes on={c} off={!user || mine} onVote={vote => change(c.id, { vote })} />}
          {!hidden && canReply && <button className="btn" onClick={reply}><span><Icon svg={icons.reply} />Reply</span></button>}
          {replies.length > 0 && (
            <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>
              <span><Icon svg={icons.comment} />{open ? "Hide" : "Show"} {replies.length} {replies.length === 1 ? "reply" : "replies"}</span>
            </button>
          )}
        </div>

        {(open || replyTo !== undefined) && (
          <div className="thread">
            {open && replies.map(r => <One key={r.id} comment={r} thread={c} {...shared} onReply={() => setReplyTo(r.by === user ? "" : `@${r.by} `)} />)}
            {replyTo !== undefined && (
              <CommentBox key={replyTo} label={"Reply to " + (replyTo.slice(1).trim() || c.by)} button="Reply" start={replyTo} onCancel={() => setReplyTo(undefined)} onSend={text => { post(text, c.id); setReplyTo(undefined); setOpen(true); }} />
            )}
          </div>
        )}
      </div>
      {menu && <Menu {...menu} items={items} onClose={() => setMenu(undefined)} />}
    </article>
  );
}

export const openDiscussion = (box: HTMLElement, props: Props) => {
  const root = createRoot(box);
  root.render(<Discussion {...props} />);
  return root;
};
