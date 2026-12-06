"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The thread's scroll box: opens on the first unread message (or the latest),
 * and follows new messages when the reader is already at the bottom.
 */
export function ChannelThread({ children, count, label }: { children: ReactNode; count: number; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const unread = el.querySelector<HTMLElement>("[data-first-new]");
    if (first.current) {
      first.current = false;
      if (unread) el.scrollTop = unread.offsetTop - 16;
      else el.scrollTop = el.scrollHeight;
      return;
    }
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
    if (nearBottom) el.scrollTop = el.scrollHeight;
  }, [count]);
  return (
    <div ref={box} className="rad-chan__scroll" tabIndex={0} role="log" aria-live="polite" aria-label={label}>
      {children}
    </div>
  );
}
