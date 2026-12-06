type ScrubOpts = {
  start?: string;
  end?: string;
  scrub?: number;
  stagger?: number;
};

/**
 * Shared from→rest scrub helper for storefront scroll stories.
 * Only animates transform/opacity keys present in `from`.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function scrubScene(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  gsapApi: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  targets: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  from: Record<string, any>,
  trigger: Element,
  opts: ScrubOpts = {}
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const to: Record<string, any> = {
    ease: "none",
    stagger: opts.stagger,
  };
  if (from.y !== undefined) to.y = 0;
  if (from.x !== undefined) to.x = 0;
  if (from.yPercent !== undefined) to.yPercent = 0;
  if (from.xPercent !== undefined) to.xPercent = 0;
  if (from.scale !== undefined) to.scale = 1;
  if (from.opacity !== undefined) to.opacity = 1;
  if (from.rotate !== undefined) to.rotate = 0;

  return gsapApi.fromTo(targets, from, {
    ...to,
    scrollTrigger: {
      trigger,
      start: opts.start ?? "top 78%",
      end: opts.end ?? "top 36%",
      scrub: opts.scrub ?? 0.6,
    },
  });
}
