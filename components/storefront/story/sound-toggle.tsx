"use client";

import { Volume2, VolumeX } from "lucide-react";
import { setSoundEnabled, useSoundEnabled } from "@/components/storefront/story/oud-sound";
import { cn } from "@/lib/utils";

export function SoundToggle({
  onLabel,
  offLabel,
  className,
}: {
  onLabel: string;
  offLabel: string;
  className?: string;
}) {
  const on = useSoundEnabled();
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => setSoundEnabled(!on)}
      className={cn("ro-story-sound", on && "is-on", className)}
    >
      <span className="ro-story-sound__bars" aria-hidden>
        <i />
        <i />
        <i />
        <i />
      </span>
      {on ? (
        <Volume2 className="size-4" strokeWidth={1.5} aria-hidden />
      ) : (
        <VolumeX className="size-4" strokeWidth={1.5} aria-hidden />
      )}
      <span>{on ? onLabel : offLabel}</span>
    </button>
  );
}
