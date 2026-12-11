"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  Check,
  CheckCheck,
  CircleAlert,
  CircleCheck,
  Clock,
  Copy,
  FileText,
  Link2,
  MessageSquareText,
  Paperclip,
  Pencil,
  Reply,
  RotateCcw,
  Send,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  deleteChannelMessageAction,
  editChannelMessageAction,
  loadOlderChannelAction,
  sendChannelMessageAction,
  setChannelIssueResolvedAction,
} from "@/app/channel-actions";
import { publishChannelUnread } from "@/components/admin/staff/channel-unread";
import { NotifyToggle } from "@/components/admin/staff/notify-toggle";
import type { ChannelAttachment, ChannelKind, ChannelMessage, ChannelPriority, ChannelRefType } from "@/lib/staff/channel";
import type { ChannelCopy } from "@/lib/staff/channel-copy";
import { cn } from "@/lib/utils";

type Person = { id: string; name: string; role: "owner" | "admin" | "support"; lastSeenAt: string | null };
type Ref = { type: ChannelRefType; id: string; label: string };
type Local = ChannelMessage & { _state?: "sending" | "failed"; _input?: Parameters<typeof sendChannelMessageAction>[0] };
type Pending = { key: string; name: string; state: "uploading" | "ready" | "error"; file?: ChannelAttachment; error?: string; preview?: string };

const SYNC_VISIBLE_MS = 3_000;
const SYNC_HIDDEN_MS = 15_000;
const GROUP_MS = 5 * 60_000;
const EDIT_WINDOW_MS = 24 * 3_600_000;
const REF_RE = /\b(RO|DP|WH|BR)-\d{4}-[A-Z0-9]{3,10}\b/g;
const REF_HREF: Record<string, string> = { RO: "/admin/requests?q=", DP: "/admin/deals?q=", WH: "/admin/wholesale?q=", BR: "/admin/brokerage?q=" };
const LINKABLE: ChannelRefType[] = ["retail", "wholesale", "deal", "brokerage", "product", "trader", "customer"];

function refHref(type: string, id: string): string | null {
  const e = encodeURIComponent(id);
  const map: Record<string, string> = {
    retail: `/admin/requests/${e}`,
    wholesale: `/admin/wholesale/${e}`,
    deal: `/admin/deals/${e}`,
    brokerage: `/admin/brokerage/${e}`,
    product: `/admin/products/${e}`,
    trader: `/admin/traders/${e}`,
    customer: `/admin/customers/${e}`,
    conversation: `/admin/inbox/${e}`,
    error: `/admin/support?q=${e}#errors`,
  };
  return map[type] ?? null;
}

function linkify(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(REF_RE)) {
    const at = m.index ?? 0;
    if (at > last) out.push(text.slice(last, at));
    out.push(
      <Link key={at} href={`${REF_HREF[m[1]!]}${encodeURIComponent(m[0])}`} prefetch={false} className="rad-chan__ref">
        <bdi dir="ltr">{m[0]}</bdi>
      </Link>
    );
    last = at + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function sortMessages(list: Local[]): Local[] {
  return [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

function bytesLabel(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function ChannelApp({
  me,
  isSupport,
  people,
  initial,
  initialIssues,
  unreadIds,
  filters,
  prefill,
  c,
  locale,
  serverNow,
}: {
  me: string;
  isSupport: boolean;
  people: Person[];
  initial: { messages: ChannelMessage[]; hasOlder: boolean };
  initialIssues: ChannelMessage[];
  unreadIds: string[];
  filters: { q: string; kind: ChannelKind | null; ref: Ref | null };
  prefill: { body: string; kind: ChannelKind | null; ref: Ref | null };
  c: ChannelCopy;
  locale: "ar" | "en";
  serverNow: number;
}) {
  const filtered = Boolean(filters.q || filters.kind || filters.ref);
  const [messages, setMessages] = useState<Local[]>(() => sortMessages(initial.messages));
  const [hasOlder, setHasOlder] = useState(initial.hasOlder);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [issues, setIssues] = useState<Map<string, ChannelMessage>>(() => new Map(initialIssues.map((m) => [m.id, m])));
  const [typing, setTyping] = useState<string[]>([]);
  const [online, setOnline] = useState<Set<string>>(() => new Set());
  const [offline, setOffline] = useState(false);
  const [unseenBelow, setUnseenBelow] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [lightbox, setLightbox] = useState<ChannelAttachment | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  /** Touch screens: the message whose tools were opened by a tap. */
  const [toolsFor, setToolsFor] = useState<string | null>(null);

  const byPerson = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const nameOf = useCallback((id: string) => (id === me ? c.you : byPerson.get(id)?.name ?? "—"), [byPerson, c.you, me]);
  const firstNewId = useRef<string | null>(unreadIds[0] ?? null);
  const unreadSet = useRef<Set<string>>(new Set(unreadIds));

  const scroller = useRef<HTMLDivElement>(null);
  const since = useRef(serverNow);
  const fmtTime = useMemo(() => new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { hour: "numeric", minute: "2-digit" }), [locale]);
  const fmtFull = useMemo(
    () => new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { dateStyle: "medium", timeStyle: "short" }),
    [locale]
  );
  const fmtDay = useMemo(() => new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "long" }), [locale]);
  const rtf = useMemo(() => new Intl.RelativeTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en", { numeric: "auto" }), [locale]);

  /** A message row’s top inside the thread (offsetTop would be relative to the page). */
  const topIn = (el: HTMLElement) => {
    const box = scroller.current!;
    return el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
  };
  const nearBottom = () => {
    const el = scroller.current;
    return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 160;
  };
  const toBottom = (smooth = false) => {
    const el = scroller.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduce ? "smooth" : "auto" });
    setUnseenBelow(0);
  };

  // ---------- merge helpers ----------
  const upsert = useCallback((incoming: ChannelMessage[], fromSync = false) => {
    if (!incoming.length) return;
    const wasNear = nearBottom();
    let added = 0;
    setMessages((prev) => {
      const map = new Map(prev.map((m) => [m.id, m]));
      for (const m of incoming) {
        if (!map.has(m.id)) {
          // While filtered (search / one record), only matching new messages join the list.
          if (fromSync && filters.ref && !(m.ref && m.ref.type === filters.ref.type && m.ref.id === filters.ref.id)) continue;
          if (fromSync && (filters.q || filters.kind)) continue;
          if (m.authorId !== me) added++;
        }
        map.set(m.id, m);
      }
      return sortMessages([...map.values()]);
    });
    setIssues((prev) => {
      const next = new Map(prev);
      for (const m of incoming) {
        if (m.kind === "issue" && !m.deletedAt) next.set(m.id, m);
        else next.delete(m.id);
      }
      return next;
    });
    if (fromSync && added) {
      window.requestAnimationFrame(() => {
        if (wasNear) toBottom(true);
        else setUnseenBelow((n) => n + added);
      });
    }
  }, [filters.kind, filters.q, filters.ref, me]);

  // ---------- live sync ----------
  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    let busy = false;
    let failures = 0;
    async function tick() {
      if (busy) return;
      busy = true;
      window.clearTimeout(timer);
      try {
        const res = await fetch(`/api/admin/channel/sync?after=${since.current}`, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { now: number; messages: ChannelMessage[]; unread: number; typing: string[]; online: string[] };
        if (stopped) return;
        since.current = data.now;
        upsert(data.messages, true);
        setTyping(data.typing);
        setOnline(new Set(data.online));
        publishChannelUnread(data.unread);
        failures = 0;
        setOffline(false);
      } catch {
        failures++;
        if (failures >= 2) setOffline(true);
      } finally {
        busy = false;
      }
      if (!stopped) timer = window.setTimeout(tick, document.visibilityState === "visible" ? SYNC_VISIBLE_MS : SYNC_HIDDEN_MS);
    }
    void tick();
    const onVis = () => {
      if (document.visibilityState === "visible") void tick();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", onVis);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("online", onVis);
    };
  }, [upsert]);

  // ---------- read receipts: what was really on screen ----------
  const queue = useRef<Set<string>>(new Set());
  const flushTimer = useRef<number | undefined>(undefined);
  const flush = useCallback(() => {
    const ids = [...queue.current];
    queue.current.clear();
    if (!ids.length) return;
    void fetch("/api/admin/channel/read", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ids }),
      keepalive: true,
    })
      .then((r) => r.json())
      .then((d: { unread?: number }) => {
        if (typeof d.unread === "number") publishChannelUnread(d.unread);
      })
      .catch(() => {});
    setMessages((prev) => prev.map((m) => (ids.includes(m.id) && !m.readBy.includes(me) ? { ...m, readBy: [...m.readBy, me] } : m)));
  }, [me]);
  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (document.visibilityState !== "visible") return;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const id = (e.target as HTMLElement).dataset.mid;
          if (!id || id.startsWith("tmp-")) continue;
          const msg = messages.find((m) => m.id === id);
          if (!msg || msg.authorId === me || msg.deletedAt || msg.readBy.includes(me)) continue;
          queue.current.add(id);
          io.unobserve(e.target);
        }
        window.clearTimeout(flushTimer.current);
        flushTimer.current = window.setTimeout(flush, 700);
      },
      { root, threshold: 0.6 }
    );
    root.querySelectorAll<HTMLElement>("[data-mid]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [messages, me, flush]);

  // ---------- first paint: unread, a linked message, or the bottom ----------
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const hash = window.location.hash.startsWith("#m-") ? window.location.hash.slice(3) : null;
    const target = hash ? el.querySelector<HTMLElement>(`[data-mid="${CSS.escape(hash)}"]`) : null;
    const firstNew = el.querySelector<HTMLElement>("[data-first-new]");
    if (target) {
      el.scrollTop = topIn(target) - 80;
      setHighlight(hash);
    } else if (firstNew) el.scrollTop = topIn(firstNew) - 24;
    else el.scrollTop = el.scrollHeight;
  }, []);
  useEffect(() => {
    if (!highlight) return;
    const t = window.setTimeout(() => setHighlight(null), 2400);
    return () => window.clearTimeout(t);
  }, [highlight]);

  // Escape closes the slide-in panel (phones/tablets).
  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPanelOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [panelOpen]);

  const jumpTo = (id: string) => {
    const el = scroller.current?.querySelector<HTMLElement>(`[data-mid="${CSS.escape(id)}"]`);
    if (!el || !scroller.current) return;
    scroller.current.scrollTo({ top: topIn(el) - 80, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    setHighlight(id);
  };

  const onScroll = () => {
    if (nearBottom()) setUnseenBelow(0);
  };

  const loadOlder = async () => {
    const first = messages.find((m) => !m.id.startsWith("tmp-"));
    if (!first || loadingOlder) return;
    setLoadingOlder(true);
    const el = scroller.current;
    const before = el ? el.scrollHeight - el.scrollTop : 0;
    const res = await loadOlderChannelAction({ beforeId: first.id, q: filters.q || undefined, kind: filters.kind ?? undefined, ref: filters.ref });
    setLoadingOlder(false);
    if (!res.ok) return;
    setHasOlder(res.hasOlder);
    setMessages((prev) => {
      const map = new Map(prev.map((m) => [m.id, m]));
      for (const m of res.messages) if (!map.has(m.id)) map.set(m.id, m);
      return sortMessages([...map.values()]);
    });
    window.requestAnimationFrame(() => {
      if (el) el.scrollTop = el.scrollHeight - before;
    });
  };

  // ---------- composer state ----------
  const [text, setText] = useState(prefill.body);
  const [kind, setKind] = useState<ChannelKind>(prefill.kind ?? "note");
  const [priority, setPriority] = useState<ChannelPriority>("");
  const [ref, setRef] = useState<Ref | null>(prefill.ref ?? filters.ref);
  const [replyTo, setReplyTo] = useState<Local | null>(null);
  const [editing, setEditing] = useState<Local | null>(null);
  const [files, setFiles] = useState<Pending[]>([]);
  const [linkOpen, setLinkOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const lastTypingPing = useRef(0);

  useEffect(() => setCoarse(window.matchMedia("(pointer: coarse)").matches), []);
  useLayoutEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [text]);

  const pingTyping = () => {
    const now = Date.now();
    if (now - lastTypingPing.current < 3_000) return;
    lastTypingPing.current = now;
    void fetch("/api/admin/channel/typing", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }).catch(() => {});
  };

  const uploadFiles = async (list: FileList | File[]) => {
    const arr = [...list].slice(0, 6 - files.length);
    for (const f of arr) {
      const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const preview = f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined;
      setFiles((prev) => [...prev, { key, name: f.name, state: "uploading", preview }]);
      const fd = new FormData();
      fd.append("file", f);
      try {
        const res = await fetch("/api/admin/channel/upload", { method: "POST", body: fd });
        const data = (await res.json()) as { ok: boolean; file?: ChannelAttachment; error?: keyof ChannelCopy["fileErrors"] };
        setFiles((prev) =>
          prev.map((p) =>
            p.key === key
              ? data.ok && data.file
                ? { ...p, state: "ready", file: data.file }
                : { ...p, state: "error", error: c.fileErrors[data.error ?? "GENERIC"] ?? c.fileErrors.GENERIC }
              : p
          )
        );
      } catch {
        setFiles((prev) => prev.map((p) => (p.key === key ? { ...p, state: "error", error: c.fileErrors.GENERIC } : p)));
      }
    }
  };

  const resetComposer = () => {
    setText("");
    setKind("note");
    setPriority("");
    setRef(filters.ref);
    setReplyTo(null);
    setEditing(null);
    files.forEach((f) => f.preview && URL.revokeObjectURL(f.preview));
    setFiles([]);
  };

  const submit = async () => {
    if (editing) {
      const body = text.trim();
      const res = await editChannelMessageAction({ id: editing.id, body });
      if (!res.ok) {
        toast.error(c.errors[res.error as keyof ChannelCopy["errors"]] ?? c.errors.GENERIC);
        return;
      }
      upsert([res.message]);
      resetComposer();
      return;
    }
    if (files.some((f) => f.state === "uploading")) return;
    const ready = files.filter((f) => f.state === "ready" && f.file);
    const body = text.trim();
    if (!body && !ready.length) return;
    const input = {
      body,
      kind,
      priority: kind === "issue" ? priority : ("" as ChannelPriority),
      parentId: replyTo?.id ?? null,
      ref,
      attachmentIds: ready.map((f) => f.file!.id),
    };
    const tmp: Local = {
      id: `tmp-${Date.now()}`,
      authorId: me,
      body,
      kind,
      priority: input.priority,
      parentId: input.parentId,
      ref,
      createdAt: new Date().toISOString(),
      editedAt: null,
      deletedAt: null,
      resolvedAt: null,
      resolvedById: null,
      attachments: ready.map((f) => f.file!),
      readBy: [],
      _state: "sending",
      _input: input,
    };
    setMessages((prev) => sortMessages([...prev, tmp]));
    resetComposer();
    window.requestAnimationFrame(() => toBottom(true));
    await deliver(tmp);
    ta.current?.focus();
  };

  const deliver = async (tmp: Local) => {
    try {
      const res = await sendChannelMessageAction(tmp._input!);
      if (!res.ok) throw new Error(res.error);
      setMessages((prev) => sortMessages([...prev.filter((m) => m.id !== tmp.id && m.id !== res.message.id), res.message]));
      if (res.message.kind === "issue") setIssues((prev) => new Map(prev).set(res.message.id, res.message));
    } catch {
      setMessages((prev) => prev.map((m) => (m.id === tmp.id ? { ...m, _state: "failed" } : m)));
    }
  };

  const doDelete = async (m: Local) => {
    if (!window.confirm(c.deleteConfirm)) return;
    const res = await deleteChannelMessageAction({ id: m.id });
    if (res.ok) upsert([res.message]);
    else toast.error(c.errors[res.error as keyof ChannelCopy["errors"]] ?? c.errors.GENERIC);
  };
  const doResolve = async (m: Local | ChannelMessage, resolved: boolean) => {
    const res = await setChannelIssueResolvedAction({ id: m.id, resolved });
    if (res.ok) upsert([res.message]);
    else toast.error(c.errors.GENERIC);
  };
  const copyLink = async (m: Local) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/admin/channel#m-${m.id}`);
      toast.success(c.copied);
    } catch {
      /* clipboard blocked */
    }
  };

  // ---------- derived ----------
  const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA");
  const todayKey = dayKey(new Date().toISOString());
  const yesterdayKey = dayKey(new Date(Date.now() - 86_400_000).toISOString());
  const dayLabel = (iso: string) => {
    const k = dayKey(iso);
    return k === todayKey ? c.today : k === yesterdayKey ? c.yesterday : fmtDay.format(new Date(iso));
  };
  const childCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of messages) if (x.parentId && !x.deletedAt) m.set(x.parentId, (m.get(x.parentId) ?? 0) + 1);
    return m;
  }, [messages]);
  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);
  const others = people.filter((p) => p.id !== me);
  const openIssues = [...issues.values()].filter((m) => !m.deletedAt).sort((a, b) => {
    const rank = (p: string) => (p === "urgent" ? 0 : p === "high" ? 1 : 2);
    return rank(a.priority) - rank(b.priority) || b.createdAt.localeCompare(a.createdAt);
  });
  const typingNames = typing.map((id) => byPerson.get(id)?.name).filter(Boolean) as string[];
  const relative = (iso: string | null) => {
    if (!iso) return c.never;
    const diff = (new Date(iso).getTime() - Date.now()) / 1000;
    const abs = Math.abs(diff);
    const [v, u]: [number, Intl.RelativeTimeFormatUnit] =
      abs < 3600 ? [Math.round(diff / 60), "minute"] : abs < 86400 ? [Math.round(diff / 3600), "hour"] : [Math.round(diff / 86400), "day"];
    return rtf.format(v, u);
  };

  const statusLine = (m: Local) => {
    if (m._state === "sending")
      return (
        <span className="rad-msg__status">
          <Clock width={12} height={12} strokeWidth={1.75} aria-hidden /> {c.sending}
        </span>
      );
    if (m._state === "failed")
      return (
        <span className="rad-msg__status is-failed">
          <AlertTriangle width={12} height={12} strokeWidth={1.75} aria-hidden /> {c.failed} ·{" "}
          <button
            type="button"
            onClick={() => {
              setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, _state: "sending" } : x)));
              void deliver({ ...m, _state: "sending" });
            }}
          >
            {c.retry}
          </button>
        </span>
      );
    const readers = m.readBy.filter((id) => id !== me);
    if (!readers.length)
      return (
        <span className="rad-msg__status">
          <Check width={12} height={12} strokeWidth={1.75} aria-hidden /> {c.sent}
        </span>
      );
    const all = others.length > 0 && others.every((p) => readers.includes(p.id));
    return (
      <span className="rad-msg__status is-seen" title={readers.map((id) => byPerson.get(id)?.name ?? "").join("، ")}>
        <CheckCheck width={12} height={12} strokeWidth={1.75} aria-hidden />{" "}
        {all ? c.seenByAll : c.seenBy.replace("{names}", readers.map((id) => byPerson.get(id)?.name ?? "—").join("، "))}
      </span>
    );
  };

  const renderAttachments = (list: ChannelAttachment[]) => {
    if (!list.length) return null;
    const images = list.filter((a) => a.mime.startsWith("image/"));
    const docs = list.filter((a) => !a.mime.startsWith("image/"));
    return (
      <div className="rad-msg__files">
        {images.length ? (
          <div className={cn("rad-msg__imgs", images.length === 1 && "is-one")}>
            {images.map((a) => (
              <button key={a.id} type="button" onClick={() => setLightbox(a)} className="rad-msg__img" aria-label={a.fileName}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/admin/channel/file/${a.id}`} alt={a.fileName} loading="lazy" width={a.width ?? undefined} height={a.height ?? undefined} />
              </button>
            ))}
          </div>
        ) : null}
        {docs.map((a) => (
          <a key={a.id} href={`/api/admin/channel/file/${a.id}?download=1`} className="rad-msg__doc" download={a.fileName}>
            <FileText width={16} height={16} strokeWidth={1.5} aria-hidden />
            <span dir="auto">{a.fileName}</span>
            <small dir="ltr">{bytesLabel(a.bytes)}</small>
          </a>
        ))}
      </div>
    );
  };

  // ---------- render ----------
  const firstNewIndex = messages.findIndex((m) => m.id === firstNewId.current);
  const canSend = (text.trim().length > 0 || files.some((f) => f.state === "ready")) && !files.some((f) => f.state === "uploading");

  return (
    <div className="rad-chan__grid" data-panel-open={panelOpen || undefined}>
      <div className="rad-chan__main">
        <div className="rad-chan__bar">
          <form className="rad-chan__search" role="search" action="/admin/channel">
            <input name="q" defaultValue={filters.q} placeholder={c.search} aria-label={c.search} className="rad-inp" />
            {filters.kind ? <input type="hidden" name="kind" value={filters.kind} /> : null}
          </form>
          <nav className="rad-chan__filters" aria-label={c.kindLabel}>
            <Link href="/admin/channel" aria-current={!filters.kind && !filters.q && !filters.ref ? "page" : undefined} prefetch={false}>
              {c.all}
            </Link>
            {(["issue", "done"] as const).map((k) => (
              <Link key={k} href={`/admin/channel?kind=${k}`} aria-current={filters.kind === k ? "page" : undefined} prefetch={false}>
                {c.kinds[k]}
              </Link>
            ))}
          </nav>
          <span className={cn("rad-chan__live", offline && "is-off")} role="status">
            <i aria-hidden />
            <span className="rad-chan__livelbl">{offline ? c.offline : c.live}</span>
          </span>
          <button type="button" className="rad-chan__panel-btn rad-btn rad-gh rad-sm" onClick={() => setPanelOpen(true)} aria-expanded={panelOpen}>
            <Users width={16} height={16} strokeWidth={1.5} aria-hidden />
            {c.panel}
            {openIssues.length ? <em>{openIssues.length}</em> : null}
          </button>
        </div>

        {filters.ref || filters.q ? (
          <div className="rad-chan__scope">
            <span>
              {filters.ref ? c.filteredRef.replace("{label}", filters.ref.label) : `${c.search}: “${filters.q}”`}
            </span>
            <Link href="/admin/channel" prefetch={false}>
              {c.showAll}
            </Link>
          </div>
        ) : null}

        <div ref={scroller} className="rad-chan__scroll" tabIndex={0} role="log" aria-live="polite" aria-relevant="additions" aria-label={c.title} onScroll={onScroll}>
          {hasOlder ? (
            <p className="rad-chan__older">
              <button type="button" onClick={loadOlder} disabled={loadingOlder} className="rad-btn rad-gh rad-sm">
                {c.older}
              </button>
            </p>
          ) : messages.length ? (
            <p className="rad-chan__day">
              <span>{c.noOlder}</span>
            </p>
          ) : null}
          {messages.length === 0 ? (
            <div className="rad-chan__empty">
              <MessageSquareText width={28} height={28} strokeWidth={1.5} aria-hidden />
              <b>{filtered ? c.emptySearch : c.empty}</b>
            </div>
          ) : (
            <ol className="rad-chan__list">
              {messages.map((m, i) => {
                const prev = messages[i - 1];
                const mine = m.authorId === me;
                const newDay = !prev || dayKey(prev.createdAt) !== dayKey(m.createdAt);
                const grouped =
                  !newDay &&
                  !!prev &&
                  prev.authorId === m.authorId &&
                  !prev.deletedAt &&
                  !m.parentId &&
                  new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < GROUP_MS &&
                  i !== firstNewIndex;
                const parent = m.parentId ? byId.get(m.parentId) : undefined;
                const replies = childCount.get(m.id) ?? 0;
                const canEdit = mine && !m.deletedAt && !m._state && Date.now() - new Date(m.createdAt).getTime() < EDIT_WINDOW_MS;
                const canDelete = !m.deletedAt && !m._state && (mine || isSupport);
                const KindIcon = m.kind === "issue" ? CircleAlert : m.kind === "done" ? CircleCheck : null;
                return (
                  <li
                    key={m.id}
                    id={`m-${m.id}`}
                    data-mid={m.id}
                    data-first-new={i === firstNewIndex && unreadSet.current.has(m.id) ? "" : undefined}
                    className={cn(
                      "rad-msg",
                      mine && "is-mine",
                      grouped && "is-grouped",
                      `is-${m.kind}`,
                      m.priority && `is-${m.priority}`,
                      m.deletedAt && "is-deleted",
                      highlight === m.id && "is-highlight",
                      toolsFor === m.id && "is-tools"
                    )}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("a,button,input,textarea,select")) return;
                      setToolsFor((cur) => (cur === m.id ? null : m.id));
                    }}
                  >
                    {newDay ? (
                      <p className="rad-chan__day">
                        <span>{dayLabel(m.createdAt)}</span>
                      </p>
                    ) : null}
                    {i === firstNewIndex && unreadSet.current.has(m.id) ? (
                      <p className="rad-chan__new">
                        <span>{c.newer}</span>
                      </p>
                    ) : null}
                    <div className="rad-msg__row">
                      {grouped ? (
                        <span className="rad-msg__gap" aria-hidden />
                      ) : (
                        <span className={cn("rad-msg__av", byPerson.get(m.authorId)?.role === "support" && "is-support")} aria-hidden>
                          {nameOf(m.authorId).trim().slice(0, 1)}
                        </span>
                      )}
                      <div className="rad-msg__body">
                        {!grouped ? (
                          <p className="rad-msg__head">
                            <b>{nameOf(m.authorId)}</b>
                            <span>{c.roles[byPerson.get(m.authorId)?.role ?? "admin"]}</span>
                            <time dateTime={m.createdAt} title={fmtFull.format(new Date(m.createdAt))}>
                              {fmtTime.format(new Date(m.createdAt))}
                            </time>
                          </p>
                        ) : null}
                        {m.deletedAt ? (
                          <div className="rad-msg__bubble">
                            <p className="rad-msg__deleted">
                              <Trash2 width={13} height={13} strokeWidth={1.5} aria-hidden /> {c.deleted}
                            </p>
                          </div>
                        ) : (
                          <div className="rad-msg__bubble">
                            {parent ? (
                              <button type="button" className="rad-msg__quote" onClick={() => jumpTo(parent.id)}>
                                <Reply width={12} height={12} strokeWidth={1.75} aria-hidden />
                                <b>{nameOf(parent.authorId)}</b>
                                <span dir="auto">{parent.deletedAt ? c.deleted : parent.body.slice(0, 120) || "📎"}</span>
                              </button>
                            ) : null}
                            {KindIcon || m.priority ? (
                              <span className="rad-msg__kind">
                                {KindIcon ? <KindIcon width={13} height={13} strokeWidth={1.75} aria-hidden /> : null}
                                {m.kind !== "note" ? c.kinds[m.kind] : null}
                                {m.priority ? <em className={`rad-msg__prio is-${m.priority}`}>{c.priority[m.priority]}</em> : null}
                              </span>
                            ) : null}
                            {m.ref ? (
                              <Link href={refHref(m.ref.type, m.ref.id) ?? "#"} className="rad-msg__refcard" prefetch={false}>
                                <Link2 width={13} height={13} strokeWidth={1.75} aria-hidden />
                                <span>{c.refTypes[m.ref.type]}</span>
                                <bdi dir="auto">{m.ref.label}</bdi>
                              </Link>
                            ) : null}
                            {m.body ? <p dir="auto">{linkify(m.body)}</p> : null}
                            {renderAttachments(m.attachments)}
                            {m.kind === "done" && m.resolvedById ? (
                              <small className="rad-msg__resolved">{c.resolvedBy.replace("{name}", nameOf(m.resolvedById))}</small>
                            ) : null}
                          </div>
                        )}
                        <div className="rad-msg__meta">
                          {mine && !m.deletedAt ? statusLine(m) : null}
                          {m.editedAt && !m.deletedAt ? <span className="rad-msg__status">{c.edited}</span> : null}
                          {replies ? (
                            <button type="button" className="rad-msg__replies" onClick={() => jumpTo(messages.filter((x) => x.parentId === m.id).at(-1)!.id)}>
                              {replies === 1 ? c.oneReply : c.replies.replace("{n}", String(replies))}
                            </button>
                          ) : null}
                        </div>
                        {!m.deletedAt && !m._state ? (
                          <div className="rad-msg__tools" role="toolbar" aria-label={c.reply}>
                            <button type="button" onClick={() => { setEditing(null); setReplyTo(m); ta.current?.focus(); }} title={c.reply} aria-label={c.reply}>
                              <Reply width={14} height={14} strokeWidth={1.5} aria-hidden />
                            </button>
                            {m.kind === "issue" ? (
                              <button type="button" onClick={() => doResolve(m, true)} title={c.resolve} aria-label={c.resolve} className="is-ok">
                                <CircleCheck width={14} height={14} strokeWidth={1.5} aria-hidden />
                                <span>{c.resolve}</span>
                              </button>
                            ) : null}
                            {m.kind === "done" && m.resolvedAt ? (
                              <button type="button" onClick={() => doResolve(m, false)} title={c.reopen} aria-label={c.reopen}>
                                <RotateCcw width={14} height={14} strokeWidth={1.5} aria-hidden />
                              </button>
                            ) : null}
                            {canEdit ? (
                              <button type="button" onClick={() => { setReplyTo(null); setEditing(m); setText(m.body); ta.current?.focus(); }} title={c.edit} aria-label={c.edit}>
                                <Pencil width={14} height={14} strokeWidth={1.5} aria-hidden />
                              </button>
                            ) : null}
                            <button type="button" onClick={() => copyLink(m)} title={c.copyLink} aria-label={c.copyLink}>
                              <Copy width={14} height={14} strokeWidth={1.5} aria-hidden />
                            </button>
                            {canDelete ? (
                              <button type="button" onClick={() => doDelete(m)} title={c.delete} aria-label={c.delete} className="is-danger">
                                <Trash2 width={14} height={14} strokeWidth={1.5} aria-hidden />
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div className="rad-chan__under">
          <p className="rad-chan__typing" aria-live="polite">
            {typingNames.length === 1
              ? c.typingOne.replace("{name}", typingNames[0]!)
              : typingNames.length > 1
                ? c.typingMany.replace("{names}", typingNames.join("، "))
                : ""}
          </p>
          {unseenBelow > 0 ? (
            <button type="button" className="rad-chan__jump" onClick={() => toBottom(true)}>
              <ArrowDown width={14} height={14} strokeWidth={1.75} aria-hidden />
              {c.jumpLatest} ({unseenBelow})
            </button>
          ) : null}
        </div>

        <div
          className={cn("rad-chan__composer", dragOver && "is-drop")}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes("Files")) {
              e.preventDefault();
              setDragOver(true);
            }
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            if (!e.dataTransfer.files.length) return;
            e.preventDefault();
            setDragOver(false);
            void uploadFiles(e.dataTransfer.files);
          }}
        >
          {replyTo || editing ? (
            <div className="rad-cmp2__strip">
              {editing ? <Pencil width={14} height={14} strokeWidth={1.5} aria-hidden /> : <Reply width={14} height={14} strokeWidth={1.5} aria-hidden />}
              <div>
                <b>{editing ? c.editing : `${c.replyingTo} ${nameOf(replyTo!.authorId)}`}</b>
                <span dir="auto">{(editing ?? replyTo)!.body.slice(0, 140)}</span>
              </div>
              <button type="button" onClick={resetComposer} aria-label={c.cancel}>
                <X width={16} height={16} strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          ) : null}

          {ref && !editing ? (
            <div className="rad-cmp2__ref">
              <Link2 width={14} height={14} strokeWidth={1.5} aria-hidden />
              <span>
                {c.aboutRecord} {c.refTypes[ref.type]}: <bdi dir="auto">{ref.label}</bdi>
              </span>
              <button type="button" onClick={() => setRef(null)} aria-label={c.unlink}>
                <X width={14} height={14} strokeWidth={1.5} aria-hidden />
              </button>
            </div>
          ) : null}

          {files.length ? (
            <ul className="rad-cmp2__files">
              {files.map((f) => (
                <li key={f.key} data-state={f.state}>
                  {f.preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={f.preview} alt="" />
                  ) : (
                    <FileText width={16} height={16} strokeWidth={1.5} aria-hidden />
                  )}
                  <span dir="auto">{f.state === "error" ? f.error : f.name}</span>
                  <button
                    type="button"
                    aria-label={`${c.cancel} ${f.name}`}
                    onClick={() => {
                      if (f.preview) URL.revokeObjectURL(f.preview);
                      setFiles((prev) => prev.filter((p) => p.key !== f.key));
                    }}
                  >
                    <X width={14} height={14} strokeWidth={1.5} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <form
            className="rad-cmp2"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <label htmlFor="chan-ta" className="sr-only">
              {c.placeholderMobile}
            </label>
            <textarea
              id="chan-ta"
              ref={ta}
              value={text}
              rows={1}
              maxLength={4000}
              dir={text ? "auto" : undefined}
              placeholder={coarse ? c.placeholderMobile : c.placeholder}
              onChange={(e) => {
                setText(e.target.value);
                if (e.target.value) pingTyping();
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape" && (replyTo || editing)) {
                  e.preventDefault();
                  resetComposer();
                  return;
                }
                if (e.key === "ArrowUp" && !text && !editing) {
                  const last = [...messages].reverse().find((m) => m.authorId === me && !m.deletedAt && !m._state);
                  if (last && Date.now() - new Date(last.createdAt).getTime() < EDIT_WINDOW_MS) {
                    e.preventDefault();
                    setEditing(last);
                    setText(last.body);
                  }
                  return;
                }
                if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                const send = e.ctrlKey || e.metaKey || (!coarse && !e.shiftKey);
                if (send) {
                  e.preventDefault();
                  void submit();
                }
              }}
              onPaste={(e) => {
                const pasted = [...e.clipboardData.files];
                if (pasted.length) {
                  e.preventDefault();
                  void uploadFiles(pasted);
                }
              }}
            />
            <div className="rad-cmp2__row">
              {!editing ? (
                <>
                  <div role="radiogroup" aria-label={c.kindLabel} className="rad-seg inline-flex">
                    {(["note", "issue", "done"] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        role="radio"
                        aria-checked={kind === k}
                        className={kind === k ? "rad-on" : undefined}
                        onClick={() => setKind(k)}
                      >
                        {c.kinds[k]}
                      </button>
                    ))}
                  </div>
                  {kind === "issue" ? (
                    <label className="rad-cmp2__prio">
                      <span className="sr-only">{c.priorityLabel}</span>
                      <select value={priority} onChange={(e) => setPriority(e.target.value as ChannelPriority)} className="rad-inp" aria-label={c.priorityLabel}>
                        {(["", "high", "urgent"] as const).map((p) => (
                          <option key={p} value={p}>
                            {c.priority[p]}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                  <button type="button" className="rad-cmp2__icon" onClick={() => fileInput.current?.click()} title={c.attachHint} aria-label={c.attach}>
                    <Paperclip width={18} height={18} strokeWidth={1.5} aria-hidden />
                  </button>
                  <input
                    ref={fileInput}
                    type="file"
                    multiple
                    hidden
                    accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,.txt,.log,.csv"
                    onChange={(e) => {
                      if (e.target.files) void uploadFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <div className="rad-cmp2__linkwrap">
                    <button type="button" className="rad-cmp2__icon" onClick={() => setLinkOpen((v) => !v)} aria-expanded={linkOpen} aria-label={c.link} title={c.link}>
                      <Link2 width={18} height={18} strokeWidth={1.5} aria-hidden />
                    </button>
                    {linkOpen ? (
                      <RecordPicker
                        c={c}
                        onPick={(r) => {
                          setRef(r);
                          setLinkOpen(false);
                          ta.current?.focus();
                        }}
                        onClose={() => setLinkOpen(false)}
                      />
                    ) : null}
                  </div>
                </>
              ) : null}
              <button type="submit" className="rad-btn rad-pri rad-sm rad-cmp2__send" disabled={!canSend}>
                <span className="rad-cmp2__sendlbl">{editing ? c.save : c.send}</span>
                <Send width={15} height={15} strokeWidth={1.75} aria-hidden className="rad-flip" />
              </button>
            </div>
          </form>
        </div>
      </div>

      <aside className="rad-chan__side" aria-label={c.panel}>
        <div className="rad-chan__side-head">
          <b>{c.panel}</b>
          <button type="button" onClick={() => setPanelOpen(false)} aria-label={c.close}>
            <X width={18} height={18} strokeWidth={1.5} aria-hidden />
          </button>
        </div>
        <section className="rad-card rad-chan__panel">
          <h2>
            <CircleAlert width={16} height={16} strokeWidth={1.5} aria-hidden />
            {c.openIssues}
            <em>{openIssues.length}</em>
          </h2>
          {openIssues.length === 0 ? (
            <p className="rad-chan__calm">
              <CircleCheck width={16} height={16} strokeWidth={1.5} aria-hidden />
              {c.noIssues}
            </p>
          ) : (
            <ul className="rad-chan__issues">
              {openIssues.map((m) => (
                <li key={m.id} data-prio={m.priority || undefined}>
                  {m.priority ? <em className={`rad-msg__prio is-${m.priority}`}>{c.priority[m.priority]}</em> : null}
                  <a
                    href={`#m-${m.id}`}
                    onClick={(e) => {
                      if (byId.has(m.id)) {
                        e.preventDefault();
                        setPanelOpen(false);
                        jumpTo(m.id);
                      }
                    }}
                  >
                    <p dir="auto">{m.body.length > 140 ? `${m.body.slice(0, 140)}…` : m.body || "📎"}</p>
                  </a>
                  {m.ref ? (
                    <Link href={refHref(m.ref.type, m.ref.id) ?? "#"} className="rad-msg__refcard" prefetch={false}>
                      <Link2 width={12} height={12} strokeWidth={1.75} aria-hidden />
                      <bdi dir="auto">{m.ref.label}</bdi>
                    </Link>
                  ) : null}
                  <div>
                    <span>
                      {nameOf(m.authorId)} · {relative(m.createdAt)}
                    </span>
                    <button type="button" onClick={() => doResolve(m, true)}>
                      {c.resolve}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rad-card rad-chan__panel">
          <h2>{c.team}</h2>
          <ul className="rad-chan__people">
            {people.map((p) => {
              const on = online.has(p.id) || p.id === me;
              return (
                <li key={p.id}>
                  <span className="rad-chan__av">
                    <span className={cn("rad-msg__av", p.role === "support" && "is-support")} aria-hidden>
                      {p.name.trim().slice(0, 1)}
                    </span>
                    <i data-on={on || undefined} aria-hidden />
                  </span>
                  <span className="rad-chan__who">
                    <b>{p.id === me ? `${p.name} (${c.you})` : p.name}</b>
                    <small>
                      {c.roles[p.role]} · {on ? c.online : p.lastSeenAt ? c.lastSeen.replace("{when}", relative(p.lastSeenAt)) : c.never}
                      {typing.includes(p.id) ? ` · ${c.typingOne.replace("{name}", "").trim()}` : ""}
                    </small>
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="mt-3">
            <NotifyToggle labels={c.notify} push={c.push} />
          </div>
        </section>
      </aside>
      {panelOpen ? <button type="button" className="rad-chan__scrim" aria-label={c.close} onClick={() => setPanelOpen(false)} /> : null}

      {lightbox ? <Lightbox file={lightbox} c={c} onClose={() => setLightbox(null)} /> : null}
    </div>
  );
}

function Lightbox({ file, c, onClose }: { file: ChannelAttachment; c: ChannelCopy; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} className="rad-lightbox" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()} aria-label={file.fileName}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/api/admin/channel/file/${file.id}`} alt={file.fileName} />
      <div className="rad-lightbox__bar">
        <span dir="auto">{file.fileName}</span>
        <a href={`/api/admin/channel/file/${file.id}?download=1`} download={file.fileName} className="rad-btn rad-gh rad-sm">
          {c.download}
        </a>
        <button type="button" className="rad-btn rad-gh rad-sm" onClick={() => ref.current?.close()} autoFocus>
          {c.close}
        </button>
      </div>
    </dialog>
  );
}

type Hit = { href: string; title: string; subtitle: string; kind: string };

/** Finds an order, deal, product, customer or trader to attach to the message. */
function RecordPicker({ c, onPick, onClose }: { c: ChannelCopy; onPick: (r: Ref) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [onClose]);
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setHits([]);
      return;
    }
    setLoading(true);
    const ctl = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/command-search?q=${encodeURIComponent(term)}`, { signal: ctl.signal });
        const data = (await res.json()) as Hit[];
        setHits(data.filter((h) => (LINKABLE as string[]).includes(h.kind)));
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => {
      ctl.abort();
      window.clearTimeout(t);
    };
  }, [q]);
  return (
    <div ref={box} className="rad-cmp2__picker" role="dialog" aria-label={c.link}>
      <input
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={c.linkSearch}
        aria-label={c.linkSearch}
        className="rad-inp"
        onKeyDown={(e) => e.key === "Escape" && onClose()}
      />
      <ul>
        {hits.map((h) => {
          const id = h.href.split("/").filter(Boolean).at(-1) ?? "";
          return (
            <li key={h.href}>
              <button type="button" onClick={() => onPick({ type: h.kind as ChannelRefType, id, label: h.title })}>
                <small>{c.refTypes[h.kind as ChannelRefType]}</small>
                <b dir="auto">{h.title}</b>
                <span dir="auto">{h.subtitle}</span>
              </button>
            </li>
          );
        })}
        {!loading && q.trim().length >= 2 && hits.length === 0 ? <li className="rad-cmp2__none">{c.linkNone}</li> : null}
      </ul>
    </div>
  );
}
