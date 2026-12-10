"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Result } from "@/app/forms";
import type { DesignIntent } from "@/domain/design-access";
import styles from "./design-gate.module.css";
export type UnlockDesign = (intent: DesignIntent) => Promise<Result>;
export function DesignGate({
  name,
  intent,
  unlock,
  beforeUnlock,
  compact = false,
}: {
  name: string;
  intent: DesignIntent;
  unlock: UnlockDesign;
  beforeUnlock?: () => void;
  compact?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <div className={`${styles.gate} ${compact ? styles.compact : ""}`}>
      <strong>{name} comes with a free account.</strong>
      <p>Sign in to unlock every design. No payment needed.</p>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError("");
            beforeUnlock?.();
            try {
              const result = await unlock(intent);
              if (result.link) router.push(result.link);
              else setError(result.error ?? "Please try again.");
            } catch {
              setError("We couldn’t start sign-in. Please try again.");
            }
          })
        }
      >
        {pending ? "Please wait…" : "Unlock with a free account"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
