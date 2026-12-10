"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyCode({ code, label, done }: { code: string; label: string; done: string }) {
  const [ok, setOk] = useState(false);
  return (
    <span className="ny-codebox">
      <code dir="ltr">{code}</code>
      <button
        type="button"
        className="ny-btn"
        onClick={async () => {
          await navigator.clipboard.writeText(code);
          setOk(true);
        }}
      >
        {ok ? <Check size={16} strokeWidth={1.5} aria-hidden /> : <Copy size={16} strokeWidth={1.5} aria-hidden />}
        {ok ? done : label}
      </button>
    </span>
  );
}
