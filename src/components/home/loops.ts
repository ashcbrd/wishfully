/** CSS owns interpolation; a shared observer starts and suspends visible demonstration loops. */
export function observeLoops(root: HTMLElement) {
  const loops = root.querySelectorAll<HTMLElement>("[data-loop]");
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        (entry.target as HTMLElement).dataset.loopVisible = String(
          entry.isIntersecting && entry.intersectionRatio >= 0.2,
        );
      }
    },
    { threshold: [0, 0.2] },
  );
  loops.forEach((loop) => observer.observe(loop));
  root.dataset.loopsReady = "true";
  return () => {
    observer.disconnect();
    delete root.dataset.loopsReady;
    loops.forEach((loop) => delete loop.dataset.loopVisible);
  };
}
