"use client";

import {
  createContext,
  useContext,
  type ReactNode,
} from "react";

export type StorefrontMotionMode = "full" | "lite";

type StorefrontMotionValue = {
  mode: StorefrontMotionMode;
  /** True when Lenis + cinematic scroll stories may run. */
  cinematic: boolean;
};

const StorefrontMotionContext = createContext<StorefrontMotionValue>({
  mode: "lite",
  cinematic: false,
});

export function StorefrontMotionProvider({
  mode,
  children,
}: {
  mode: StorefrontMotionMode;
  children: ReactNode;
}) {
  return (
    <StorefrontMotionContext.Provider
      value={{ mode, cinematic: mode === "full" }}
    >
      {children}
    </StorefrontMotionContext.Provider>
  );
}

export function useStorefrontMotion() {
  return useContext(StorefrontMotionContext);
}

/** Alias used by scroll stories. */
export function useStoryContext() {
  return useStorefrontMotion();
}
