"use client";

import { cn } from "@/lib/utils";
import type { HTMLAttributes, ReactNode } from "react";

/**
 * Lightweight story chapter wrapper — marks sections for GSAP queries.
 */
export function StorySection({
  story,
  className,
  children,
  as: Tag = "section",
  ...rest
}: {
  story: string;
  className?: string;
  children: ReactNode;
  as?: "section" | "div" | "article";
} & HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      data-story={story}
      className={cn(className)}
      {...rest}
    >
      {children}
    </Tag>
  );
}
