"use client";
import { useEffect, useRef, useState } from "react";
import { christmasAvailable } from "@/domain/special-designs";
import styles from "./christmas-effects.module.css";
export function ChristmasEffects() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [motion, setMotion] = useState(false);
  const [active, setActive] = useState(true);
  useEffect(() => {
    const player = audio.current;
    if (player && christmasAvailable() && !document.hidden) {
      player.volume = 0.25;
      // Audible autoplay may be blocked. Keep the explicit Play control usable.
      void player.play().catch(() => {});
    }
    return () => player?.pause();
  }, []);
  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotion(!query.matches);
    update();
    query.addEventListener("change", update);
    const stop = () => {
      if (document.hidden) {
        audio.current?.pause();
        setPlaying(false);
      }
    };
    document.addEventListener("visibilitychange", stop);
    const timer = setInterval(() => {
      if (!christmasAvailable()) {
        audio.current?.pause();
        setPlaying(false);
        setActive(false);
        clearInterval(timer);
        window.location.reload();
      }
    }, 1000);
    return () => {
      clearInterval(timer);
      query.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", stop);
    };
  }, []);
  if (!active) return null;
  return (
    <aside
      className={styles.root}
      data-motion={motion}
      aria-label="Christmas atmosphere"
    >
      <div className={styles.lights} aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      {motion && (
        <div className={styles.snow} aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <i
              key={i}
              style={{ left: `${i * 6.5}%`, animationDelay: `-${i % 7}s` }}
            >
              ❄
            </i>
          ))}
        </div>
      )}
      <audio
        ref={audio}
        src="/artwork/collection/christmas.mp3"
        preload="auto"
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setPlaying(false)}
      />
      <button
        type="button"
        className="secondary"
        aria-pressed={playing}
        onClick={async () => {
          if (!audio.current) return;
          if (playing) audio.current.pause();
          else {
            audio.current.volume = 0.25;
            try {
              await audio.current.play();
            } catch {
              setPlaying(false);
            }
          }
        }}
      >
        ♫ {playing ? "Pause" : "Play"} Christmas music
      </button>
      <button
        type="button"
        className="secondary"
        aria-pressed={motion}
        onClick={() => setMotion(!motion)}
      >
        {motion ? "Pause" : "Enable"} snow and lights
      </button>
      <small>
        “Wish Background” by Kevin MacLeod ·{" "}
        <a
          href="https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100391"
          target="_blank"
          rel="noopener noreferrer"
        >
          Source
        </a>{" "}
        ·{" "}
        <a
          href="https://creativecommons.org/licenses/by/4.0/"
          target="_blank"
          rel="noopener noreferrer"
        >
          CC BY 4.0
        </a>{" "}
        · Two-minute excerpt with fades.
      </small>
    </aside>
  );
}
