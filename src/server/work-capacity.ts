import "server-only";
import { ActionError } from "./result";

/** Bound expensive work per process without an unbounded waiting queue. */
export function workCapacity(maximum: number) {
  let active = 0;
  return async function run<T>(operation: () => Promise<T>): Promise<T> {
    if (active >= maximum)
      throw new ActionError(
        "This service is busy. Please try again in a moment.",
      );
    active++;
    try {
      return await operation();
    } finally {
      active--;
    }
  };
}
