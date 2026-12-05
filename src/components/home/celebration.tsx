"use client";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { scenes } from "./samples";
import { Icon } from "../icons/icon";

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(update: () => void) {
  const query = matchMedia(motionQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

export function Celebration({
  active,
  onChange,
  suspended,
}: {
  active: number;
  onChange: (index: number) => void;
  suspended: boolean;
}) {
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => matchMedia(motionQuery).matches,
    () => true,
  );
  const [userPaused, setUserPaused] = useState<boolean | null>(null);
  const [phase, setPhase] = useState<"idle" | "leaving" | "arriving">("idle");
  const [visible, setVisible] = useState(true);
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set());
  const [failed, setFailed] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const paused = userPaused ?? reduced;
  const next = useCallback(() => {
    if (phase !== "idle" || loaded.size !== scenes.length || failed) return;
    if (reduced) onChange((active + 1) % scenes.length);
    else setPhase("leaving");
  }, [active, failed, loaded.size, onChange, phase, reduced]);
  useEffect(() => {
    if (!stage.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.15 },
    );
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function schedule() {
      clearTimeout(timer);
      if (
        !paused &&
        !suspended &&
        visible &&
        !document.hidden &&
        phase === "idle" &&
        !failed &&
        loaded.size === scenes.length
      )
        timer = setTimeout(next, 7000);
    }
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [failed, loaded.size, next, paused, phase, suspended, visible]);
  // If a motion preference changes mid-transition, finish rather than leave a hidden layer.
  useEffect(() => {
    if (phase === "idle") return;
    const timeout = setTimeout(
      () => {
        if (phase === "leaving") {
          onChange((active + 1) % scenes.length);
          setPhase("arriving");
        } else setPhase("idle");
      },
      reduced ? 0 : phase === "leaving" ? 360 : 720,
    );
    return () => clearTimeout(timeout);
  }, [active, onChange, phase, reduced]);
  return (
    <>
      <div
        ref={stage}
        className="celebration-stage"
        role="img"
        aria-label={scenes[active].alt}
      >
        {scenes.map((scene, index) => (
          <div
            key={scene.occasion}
            aria-hidden="true"
            className={`celebration-person scene-${scene.occasion}${active === index ? ` is-current phase-${reduced ? "idle" : phase}` : ""}`}
          >
            <Image
              src={`/hero/people-${scene.occasion}-natural-v2.png`}
              alt=""
              width={1672}
              height={941}
              sizes="(max-width: 700px) 800px, 1680px"
              loading="eager"
              fetchPriority={index === 0 ? "high" : "low"}
              onLoad={() =>
                setLoaded((previous) => new Set(previous).add(index))
              }
              onError={() => setFailed(true)}
            />
          </div>
        ))}
      </div>
      <div className="scene-controls" aria-label="Celebration animation">
        <span>{scenes[active].label}</span>
        <button
          type="button"
          disabled={failed}
          onClick={() => setUserPaused(!paused)}
          aria-pressed={paused}
          aria-label={`${paused ? "Play" : "Pause"} celebration animation`}
        >
          <Icon name={paused ? "play" : "pause"} />
        </button>
        <button
          type="button"
          disabled={phase !== "idle" || loaded.size !== scenes.length || failed}
          onClick={next}
          aria-label="Show next celebration"
        >
          <Icon name="next" />
        </button>
      </div>
    </>
  );
}
