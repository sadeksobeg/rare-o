"use client";

import { useEffect, useState } from "react";

/** Live team-channel unread count shared by the shell pulse, the channel and the sidebar. */
const EVENT = "ro:channel-unread";
let current: number | null = null;

export function publishChannelUnread(n: number): void {
  if (current === n) return;
  current = n;
  window.dispatchEvent(new CustomEvent<number>(EVENT, { detail: n }));
  // "(3) RARE OUD …" in the tab title while something is unread.
  const base = document.title.replace(/^\(\d+\)\s+/, "");
  document.title = n > 0 ? `(${n}) ${base}` : base;
}

/** null until the first live value arrives (the server-rendered badge shows until then). */
export function useChannelUnread(): number | null {
  const [n, setN] = useState<number | null>(current);
  useEffect(() => {
    const on = (e: Event) => setN((e as CustomEvent<number>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return n;
}
