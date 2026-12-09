const clamp = (value: number) => Math.min(1, Math.max(0, value));
function segment(progress: number, start: number, end: number) {
  const t = clamp((progress - start) / (end - start));
  return t * t * (3 - 2 * t);
}

/** Overlapping stages give the artwork time to settle before the next section. */
export function heroTimeline(progress: number) {
  return {
    straighten: segment(progress, 0, 0.3),
    expand: segment(progress, 0.02, 0.62),
    copyExit: segment(progress, 0.02, 0.3),
    scene: segment(progress, 0.25, 1),
    caption: segment(progress, 0.58, 0.78),
  };
}

/** Time-based damping behaves consistently on 60 Hz and high-refresh screens. */
export function followScroll(current: number, target: number, elapsed: number) {
  const next =
    current + (target - current) * (1 - Math.exp(-Math.max(0, elapsed) / 70));
  return Math.abs(target - next) < 0.0001 ? target : next;
}
